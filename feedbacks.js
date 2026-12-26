const { combineRgb } = require('@companion-module/base')

module.exports = async function (self) {
	self.setFeedbackDefinitions({
		connected: {
			name: 'Connected to control server',
			type: 'boolean',
			defaultStyle: {
				bgcolor: combineRgb(0, 200, 0),
				color: combineRgb(0, 0, 0),
			},
			options: [],
			callback: () => !!self.state.connected,
		},
		disconnected: {
			name: 'Disconnected from control server',
			type: 'boolean',
			defaultStyle: {
				bgcolor: combineRgb(200, 0, 0),
				color: combineRgb(255, 255, 255),
			},
			options: [],
			callback: () => !self.state.connected,
		},
		timer_state: {
			name: 'Timer state',
			type: 'boolean',
			defaultStyle: {
				bgcolor: combineRgb(0, 170, 0),
				color: combineRgb(255, 255, 255),
			},
			options: [
				{
					type: 'dropdown',
					id: 'state',
					label: 'State',
					default: 'running',
					choices: [
						{ id: 'idle', label: 'Idle (reset)' },
						{ id: 'running', label: 'Running' },
						{ id: 'paused', label: 'Paused' },
						{ id: 'stopped', label: 'Stopped' },
						{ id: 'finished', label: 'Finished' },
					],
				},
			],
			callback: ({ options }) => self.state.connected && self.timer.state === options.state,
		},
		alert: {
			name: 'Alert active',
			description: 'True when the countdown has reached the alert threshold configured on the settings page.',
			type: 'boolean',
			defaultStyle: {
				bgcolor: combineRgb(200, 0, 0),
				color: combineRgb(255, 255, 255),
			},
			options: [
				{
					type: 'dropdown',
					id: 'level',
					label: 'Alert',
					default: 'any',
					choices: [
						{ id: 'any', label: 'Alert 1 or Alert 2' },
						{ id: '1', label: 'Alert 1 only' },
						{ id: '2', label: 'Alert 2' },
					],
				},
			],
			callback: ({ options }) => {
				const level = self.alertLevel(self.remainingMs())
				if (options.level === 'any') return level > 0
				return String(level) === options.level
			},
		},
		logo_visible: {
			name: 'Logo visible',
			type: 'boolean',
			defaultStyle: {
				bgcolor: combineRgb(0, 90, 200),
				color: combineRgb(255, 255, 255),
			},
			options: [],
			callback: () => !!self.settings.logoEnabled,
		},
	})
}
