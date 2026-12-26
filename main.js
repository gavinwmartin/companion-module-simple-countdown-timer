const { InstanceBase, Regex, runEntrypoint, InstanceStatus } = require('@companion-module/base')
const UpgradeScripts = require('./upgrades')
const UpdateActions = require('./actions')
const UpdateFeedbacks = require('./feedbacks')
const UpdateVariableDefinitions = require('./variables')
const UpdatePresets = require('./presets')

/**
 * Bitfocus Companion module: Simple Countdown Timer (control-server.js)
 *
 * Control server API:
 *  - GET   /api/health        -> { ok: true, actions: [...] }
 *  - GET   /api/status        -> { timer: {...} }
 *  - POST  /api/action        -> { action: "start" | "pause" | "toggle" | "stop" | "reset" | "adjust" | "fullscreen", seconds? }
 *  - PATCH /api/settings      -> { settings: { ...partial } }
 *  - POST  /api/presets/load  -> { name }
 *
 * Live timer/settings updates are pushed over WebSocket at ws(s)://<host>:<port>/control
 */
class ModuleInstance extends InstanceBase {
	constructor(internal) {
		super(internal)

		this.state = {
			connected: false,
			lastAction: '',
			lastMessage: '',
			supportedActions: [],
		}

		this.timer = { state: 'idle' }
		this.settings = {}
		this.presetNames = []
		this.clockOffset = 0

		this._socket = undefined
		this._reconnectTimer = undefined
		this._pollTimer = undefined
		this._tickTimer = undefined
		this._lastVariables = {}
	}

	async init(config) {
		this.config = config

		this.updateActions()
		this.updateFeedbacks()
		this.updateVariableDefinitions()
		this.updatePresets()

		this.connect()
		this._tickTimer = setInterval(() => this.updateVariables(), 250)
	}

	async destroy() {
		this.disconnect()
		if (this._tickTimer) clearInterval(this._tickTimer)
		this._tickTimer = undefined
		this.log('debug', 'destroy')
	}

	async configUpdated(config) {
		this.config = config
		this.connect()
	}

	get baseUrl() {
		const { host, port, ssl } = this.config || {}
		if (!host || !port) return null
		const proto = ssl ? 'https' : 'http'
		return `${proto}://${host}:${port}`
	}

	getConfigFields() {
		return [
			{
				type: 'textinput',
				id: 'host',
				label: 'Control server host',
				width: 8,
				regex: Regex.HOSTNAME,
				default: '127.0.0.1',
			},
			{
				type: 'textinput',
				id: 'port',
				label: 'Control server port',
				width: 4,
				regex: Regex.PORT,
				default: '3000',
			},
			{
				type: 'checkbox',
				id: 'ssl',
				label: 'Use HTTPS',
				width: 4,
				default: false,
			},
		]
	}

	// -------------------------------------------------------------------------
	// Connection
	// -------------------------------------------------------------------------

	connect() {
		this.disconnect()

		if (!this.baseUrl) {
			this.setConnected(false, 'Host and port are required', InstanceStatus.BadConfig)
			return
		}

		this.updateStatus(InstanceStatus.Connecting)
		this.refreshState().catch(() => null)

		if (typeof WebSocket === 'undefined') {
			// Older runtimes without a global WebSocket: fall back to polling.
			this._pollTimer = setInterval(() => this.pollStatus().catch(() => null), 1000)
			return
		}

		const wsUrl = `${this.baseUrl.replace(/^http/, 'ws')}/control`
		let socket
		try {
			socket = new WebSocket(wsUrl)
		} catch (error) {
			this.setConnected(false, error.message)
			this.scheduleReconnect()
			return
		}
		this._socket = socket

		socket.addEventListener('open', () => {
			if (this._socket !== socket) return
			this.setConnected(true, 'OK')
		})
		socket.addEventListener('message', (event) => {
			if (this._socket !== socket) return
			this.handleMessage(event.data)
		})
		socket.addEventListener('close', () => {
			if (this._socket !== socket) return
			this._socket = undefined
			this.setConnected(false, `Cannot reach ${wsUrl}`)
			this.scheduleReconnect()
		})
		socket.addEventListener('error', () => {
			// 'close' follows and handles reconnecting
		})
	}

	disconnect() {
		if (this._reconnectTimer) clearTimeout(this._reconnectTimer)
		this._reconnectTimer = undefined
		if (this._pollTimer) clearInterval(this._pollTimer)
		this._pollTimer = undefined

		const socket = this._socket
		this._socket = undefined
		if (socket) {
			try {
				socket.close()
			} catch (_error) {
				// ignore
			}
		}
	}

	scheduleReconnect() {
		if (this._reconnectTimer) return
		this._reconnectTimer = setTimeout(() => {
			this._reconnectTimer = undefined
			this.connect()
		}, 3000)
	}

	setConnected(connected, message, status) {
		const changed = this.state.connected !== connected
		this.state.connected = connected
		this.state.lastMessage = message
		this.updateStatus(status ?? (connected ? InstanceStatus.Ok : InstanceStatus.ConnectionFailure))
		if (changed && !connected) this.log('error', `Countdown control server: ${message}`)
		this.updateVariables()
		this.checkFeedbacks()
	}

	handleMessage(raw) {
		let data
		try {
			data = JSON.parse(String(raw))
		} catch (_error) {
			return
		}

		if (data.type === 'timer' && data.timer) {
			this.applyTimer(data.timer)
		} else if (data.type === 'settings' && data.settings) {
			this.settings = data.settings
			this.updateVariables()
			this.checkFeedbacks()
		} else if (data.type === 'presets' && Array.isArray(data.names)) {
			this.presetNames = data.names
			this.updateActions()
		}
	}

	applyTimer(timer) {
		this.timer = timer
		this.clockOffset = timer.serverNow - Date.now()
		this.updateVariables()
		this.checkFeedbacks()
	}

	async pollStatus() {
		const status = await this.sendApiRequest('/api/status', { method: 'GET' })
		if (status?.timer) this.applyTimer(status.timer)
		const settings = await this.sendApiRequest('/api/settings', { method: 'GET' })
		if (settings?.settings) this.settings = settings.settings
	}

	// -------------------------------------------------------------------------
	// HTTP API
	// -------------------------------------------------------------------------

	/**
	 * Generic API request helper (JSON in/out)
	 */
	async sendApiRequest(path, { method = 'POST', body } = {}) {
		if (!this.baseUrl) {
			this.setConnected(false, 'Host and port are required', InstanceStatus.BadConfig)
			return null
		}

		const headers = {}
		let requestBody = undefined

		if (body !== undefined) {
			headers['Content-Type'] = 'application/json'
			requestBody = JSON.stringify(body)
		}

		try {
			const response = await fetch(`${this.baseUrl}${path}`, {
				method,
				headers,
				body: requestBody,
			})

			const text = await response.text()
			let payload = text

			try {
				payload = text ? JSON.parse(text) : null
			} catch (_error) {
				// leave payload as raw text
			}

			if (!response.ok) {
				const reason = typeof payload === 'object' && payload?.error ? payload.error : text
				this.state.lastMessage = `HTTP ${response.status}: ${reason}`
				this.log('warn', `Countdown control server rejected ${path}: ${this.state.lastMessage}`)
				this.updateVariables()
				return null
			}

			this.state.lastMessage = 'OK'
			if (!this._socket) this.setConnected(true, 'OK')
			else this.updateVariables()
			return payload
		} catch (error) {
			this.setConnected(false, error.message)
			return null
		}
	}

	/**
	 * POST an action to the control server
	 */
	async sendAction(action, extra = {}) {
		const payload = await this.sendApiRequest('/api/action', {
			method: 'POST',
			body: { action, ...extra },
		})

		if (payload) {
			this.state.lastAction = action
			if (payload.timer) this.applyTimer(payload.timer)
			else this.updateVariables()
		}

		return payload
	}

	async patchSettings(partial) {
		const payload = await this.sendApiRequest('/api/settings', {
			method: 'PATCH',
			body: { settings: partial },
		})
		if (payload?.settings) {
			this.settings = payload.settings
			this.updateVariables()
			this.checkFeedbacks()
		}
		return payload
	}

	async loadPreset(name) {
		const payload = await this.sendApiRequest('/api/presets/load', { method: 'POST', body: { name } })
		if (payload?.settings) {
			this.settings = payload.settings
			this.state.lastAction = `preset: ${name}`
			this.updateVariables()
			this.checkFeedbacks()
		}
		return payload
	}

	async refreshState() {
		const payload = await this.sendApiRequest('/api/health', { method: 'GET' })
		if (payload && typeof payload === 'object') {
			this.state.supportedActions = Array.isArray(payload.actions) ? payload.actions : []
			this.updateVariables()
			this.checkFeedbacks()
		}
		const presets = await this.sendApiRequest('/api/presets', { method: 'GET' })
		if (Array.isArray(presets?.presets)) {
			this.presetNames = presets.presets.map((p) => p.name)
			this.updateActions()
		}
	}

	// -------------------------------------------------------------------------
	// Timer maths (mirrors the display page)
	// -------------------------------------------------------------------------

	remainingMs() {
		const now = Date.now() + this.clockOffset
		const t = this.timer
		switch (t.state) {
			case 'running':
				return Math.max(t.endsAt - now, 0)
			case 'paused':
			case 'stopped':
				return t.remainingMs || 0
			case 'finished':
				return 0
			default:
				return this.idleRemainingMs(now)
		}
	}

	idleRemainingMs(now) {
		const s = this.settings
		if (s.mode === 'time') {
			if (!s.targetTime) return 0
			const [h, m, sec] = s.targetTime.split(':').map((v) => parseInt(v, 10) || 0)
			const target = new Date(now)
			target.setHours(h, m, sec || 0, 0)
			if (target.getTime() <= now) target.setDate(target.getDate() + 1)
			return target.getTime() - now
		}
		if (s.durHours === undefined) return this.timer.remainingNowMs || 0
		const h = parseInt(s.durHours, 10) || 0
		const m = parseInt(s.durMinutes, 10) || 0
		const sec = parseInt(s.durSeconds, 10) || 0
		return ((h * 60 + m) * 60 + sec) * 1000
	}

	alertLevel(ms) {
		const s = this.settings
		const sec = Math.floor(ms / 1000)
		const t1 = Number(s.alert1Minutes) * 60 + Number(s.alert1Seconds)
		const t2 = Number(s.alert2Minutes) * 60 + Number(s.alert2Seconds)
		if (s.alert2Enabled && t2 > 0 && sec <= t2) return 2
		if (s.alert1Enabled && t1 > 0 && sec <= t1) return 1
		return 0
	}

	// -------------------------------------------------------------------------
	// Companion plumbing
	// -------------------------------------------------------------------------

	updateActions() {
		UpdateActions(this)
	}

	updateFeedbacks() {
		UpdateFeedbacks(this)
	}

	updateVariableDefinitions() {
		UpdateVariableDefinitions(this)
	}

	updateVariables() {
		const ms = this.remainingMs()
		const total = Math.floor(ms / 1000)
		const h = Math.floor(total / 3600)
		const m = Math.floor((total % 3600) / 60)
		const s = total % 60
		const pad = (n) => String(n).padStart(2, '0')
		const alert = this.alertLevel(ms)

		const values = {
			connected: this.state.connected ? 'true' : 'false',
			state: this.timer.state || 'idle',
			remaining: `${pad(h)}:${pad(m)}:${pad(s)}`,
			remaining_short: h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`,
			remaining_hours: pad(h),
			remaining_minutes: pad(m),
			remaining_seconds: pad(s),
			remaining_total_seconds: String(total),
			alert_level: String(alert),
			message: this.settings.messageText || '',
			sub_message: this.settings.subMessageText || '',
			logo_visible: this.settings.logoEnabled ? 'true' : 'false',
			last_action: this.state.lastAction || '',
			supported_actions: (this.state.supportedActions || []).join(', '),
			last_message: this.state.lastMessage || '',
		}

		const changed = {}
		for (const [key, value] of Object.entries(values)) {
			if (this._lastVariables[key] !== value) changed[key] = value
		}
		if (Object.keys(changed).length === 0) return

		const alertChanged = 'alert_level' in changed
		this._lastVariables = values
		this.setVariableValues(changed)
		if (alertChanged) this.checkFeedbacks('alert')
	}

	updatePresets() {
		UpdatePresets(this)
	}
}

runEntrypoint(ModuleInstance, UpgradeScripts)
