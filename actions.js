module.exports = function (self) {
	const presetChoices = (self.presetNames || []).map((name) => ({ id: name, label: name }))

	self.setActionDefinitions({
		start: {
			name: 'Start countdown',
			options: [],
			callback: async () => self.sendAction('start'),
		},
		pause: {
			name: 'Pause countdown',
			options: [],
			callback: async () => self.sendAction('pause'),
		},
		toggle: {
			name: 'Start / pause toggle',
			options: [],
			callback: async () => self.sendAction('toggle'),
		},
		reset: {
			name: 'Reset countdown',
			options: [],
			callback: async () => self.sendAction('reset'),
		},
		stop: {
			name: 'Stop countdown',
			options: [],
			callback: async () => self.sendAction('stop'),
		},
		adjust: {
			name: 'Add / remove time',
			description: 'Use a negative number to remove time. Works while running, paused or idle.',
			options: [
				{
					type: 'number',
					id: 'minutes',
					label: 'Minutes',
					default: 1,
					min: -999,
					max: 999,
				},
				{
					type: 'number',
					id: 'seconds',
					label: 'Seconds',
					default: 0,
					min: -59,
					max: 59,
				},
			],
			callback: async ({ options }) =>
				self.sendAction('adjust', { seconds: Number(options.minutes) * 60 + Number(options.seconds) }),
		},
		set_duration: {
			name: 'Set duration',
			options: [
				{ type: 'number', id: 'hours', label: 'Hours', default: 0, min: 0, max: 99 },
				{ type: 'number', id: 'minutes', label: 'Minutes', default: 5, min: 0, max: 59 },
				{ type: 'number', id: 'seconds', label: 'Seconds', default: 0, min: 0, max: 59 },
				{ type: 'checkbox', id: 'reset', label: 'Reset the timer to the new duration', default: true },
			],
			callback: async ({ options }) => {
				await self.patchSettings({
					mode: 'duration',
					durHours: String(options.hours),
					durMinutes: String(options.minutes),
					durSeconds: String(options.seconds),
				})
				if (options.reset) await self.sendAction('reset')
			},
		},
		set_target_time: {
			name: 'Count down to a time of day',
			options: [
				{
					type: 'textinput',
					id: 'time',
					label: 'Target time (HH:MM or HH:MM:SS, 24h)',
					default: '10:30',
					regex: '/^([01]?\\d|2[0-3]):[0-5]\\d(:[0-5]\\d)?$/',
				},
				{ type: 'checkbox', id: 'reset', label: 'Reset the timer to the new time', default: true },
			],
			callback: async ({ options }) => {
				await self.patchSettings({ mode: 'time', targetTime: options.time })
				if (options.reset) await self.sendAction('reset')
			},
		},
		set_message: {
			name: 'Set top message',
			options: [
				{
					type: 'textinput',
					id: 'text',
					label: 'Text (leave empty to hide)',
					default: '',
					useVariables: true,
				},
			],
			callback: async ({ options }, context) => {
				const text = await context.parseVariablesInString(options.text)
				await self.patchSettings({ messageText: text })
			},
		},
		set_sub_message: {
			name: 'Set bottom message',
			options: [
				{
					type: 'textinput',
					id: 'text',
					label: 'Text (leave empty to hide)',
					default: '',
					useVariables: true,
				},
			],
			callback: async ({ options }, context) => {
				const text = await context.parseVariablesInString(options.text)
				await self.patchSettings({ subMessageText: text })
			},
		},
		set_overlay: {
			name: 'Set custom text',
			description: 'Changes one of the custom text items from the "Custom text & clocks" section of the settings page.',
			options: [
				{ type: 'number', id: 'index', label: 'Text number', default: 1, min: 1, max: 8 },
				{ type: 'checkbox', id: 'changeText', label: 'Change the text', default: true },
				{
					type: 'textinput',
					id: 'text',
					label: 'Text',
					default: '',
					useVariables: true,
					isVisible: (options) => !!options.changeText,
				},
				{
					type: 'dropdown',
					id: 'visibility',
					label: 'Visibility',
					default: 'unchanged',
					choices: [
						{ id: 'unchanged', label: 'Leave as is' },
						{ id: 'show', label: 'Show' },
						{ id: 'hide', label: 'Hide' },
						{ id: 'toggle', label: 'Toggle' },
					],
				},
			],
			callback: async ({ options }, context) => {
				const overlays = (self.settings.overlays || []).map((o) => ({ ...o }))
				const idx = Math.max(Number(options.index) - 1, 0)
				while (overlays.length <= idx) overlays.push({})
				const target = overlays[idx]
				if (options.changeText) target.text = await context.parseVariablesInString(options.text)
				if (options.visibility === 'show') target.enabled = true
				else if (options.visibility === 'hide') target.enabled = false
				else if (options.visibility === 'toggle') target.enabled = target.enabled === false
				await self.patchSettings({ overlays })
			},
		},
		logo: {
			name: 'Show / hide logo',
			options: [
				{
					type: 'dropdown',
					id: 'mode',
					label: 'Logo',
					default: 'toggle',
					choices: [
						{ id: 'show', label: 'Show' },
						{ id: 'hide', label: 'Hide' },
						{ id: 'toggle', label: 'Toggle' },
					],
				},
			],
			callback: async ({ options }) => {
				const enabled = options.mode === 'toggle' ? !self.settings.logoEnabled : options.mode === 'show'
				await self.patchSettings({ logoEnabled: enabled })
			},
		},
		load_preset: {
			name: 'Load preset',
			description: 'Applies a preset saved on the countdown settings page.',
			options: [
				{
					type: 'dropdown',
					id: 'name',
					label: 'Preset',
					default: presetChoices[0]?.id ?? '',
					choices: presetChoices,
					allowCustom: true,
				},
				{ type: 'checkbox', id: 'reset', label: 'Reset the timer after loading', default: true },
			],
			callback: async ({ options }) => {
				await self.loadPreset(options.name)
				if (options.reset) await self.sendAction('reset')
			},
		},
		fullscreen: {
			name: 'Toggle fullscreen',
			description:
				'Browsers only allow true fullscreen from a click on the display itself; otherwise this hides the display top bar.',
			options: [],
			callback: async () => self.sendAction('fullscreen'),
		},
		health_check: {
			name: 'Health check (refresh supported actions)',
			options: [],
			callback: async () => self.refreshState(),
		},
	})
}
