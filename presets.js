const { combineRgb } = require('@companion-module/base')

module.exports = function (self) {
	const presets = {}

	// Colors
	const white = combineRgb(255, 255, 255)
	const black = combineRgb(0, 0, 0)
	const grey = combineRgb(50, 50, 50)

	const green = combineRgb(0, 170, 0)
	const amber = combineRgb(255, 170, 0)
	const red = combineRgb(200, 0, 0)
	const darkRed = combineRgb(136, 0, 0)
	const blue = combineRgb(0, 90, 200)

	const disconnectedFeedback = {
		feedbackId: 'disconnected',
		style: {
			color: white,
			bgcolor: grey,
		},
	}

	// Helper to build a simple action button
	const makeButton = (id, category, label, emoji, bgcolor, actionId, options = {}, feedbacks = []) => {
		presets[id] = {
			type: 'button',
			category,
			name: label,
			style: {
				text: `${emoji}\n${label.toUpperCase()}`,
				size: '18',
				color: white,
				bgcolor,
			},
			steps: [
				{
					down: [{ actionId, options }],
					up: [],
				},
			],
			// If disconnected, make the button obviously "not ready"
			feedbacks: [...feedbacks, disconnectedFeedback],
		}
	}

	// Transport controls
	makeButton('timer-start', 'Timer', 'Start', '▶', green, 'start')
	makeButton('timer-pause', 'Timer', 'Pause', '⏸', amber, 'pause')
	makeButton('timer-toggle', 'Timer', 'Start/Pause', '⏯', black, 'toggle', {}, [
		{ feedbackId: 'timer_state', options: { state: 'running' }, style: { bgcolor: green, color: white } },
		{ feedbackId: 'timer_state', options: { state: 'paused' }, style: { bgcolor: amber, color: black } },
	])
	makeButton('timer-stop', 'Timer', 'Stop', '⏹', red, 'stop')
	makeButton('timer-reset', 'Timer', 'Reset', '↺', blue, 'reset')

	// Adjust time
	makeButton('timer-add-1', 'Adjust', '+1 min', '➕', black, 'adjust', { minutes: 1, seconds: 0 })
	makeButton('timer-sub-1', 'Adjust', '-1 min', '➖', black, 'adjust', { minutes: -1, seconds: 0 })
	makeButton('timer-add-5', 'Adjust', '+5 min', '➕', black, 'adjust', { minutes: 5, seconds: 0 })
	makeButton('timer-sub-5', 'Adjust', '-5 min', '➖', black, 'adjust', { minutes: -5, seconds: 0 })

	for (const minutes of [5, 10, 15, 30]) {
		makeButton(`timer-set-${minutes}`, 'Adjust', `Set ${minutes} min`, '⏱', black, 'set_duration', {
			hours: 0,
			minutes,
			seconds: 0,
			reset: true,
		})
	}

	// Display
	makeButton('timer-fullscreen', 'Display', 'Fullscreen', '⛶', black, 'fullscreen')
	makeButton('timer-logo', 'Display', 'Logo', '🖼', black, 'logo', { mode: 'toggle' }, [
		{ feedbackId: 'logo_visible', style: { bgcolor: blue, color: white } },
	])
	makeButton('timer-clear-sub', 'Display', 'Clear bottom msg', '🧹', black, 'set_sub_message', { text: '' })

	// Time remaining readout – press to start/pause
	presets['timer-remaining'] = {
		type: 'button',
		category: 'Status',
		name: 'Time remaining (press to start/pause)',
		style: {
			text: `$(simple-countdown:remaining_short)`,
			size: '24',
			color: white,
			bgcolor: black,
		},
		steps: [
			{
				down: [{ actionId: 'toggle', options: {} }],
				up: [],
			},
		],
		feedbacks: [
			{ feedbackId: 'timer_state', options: { state: 'running' }, style: { bgcolor: combineRgb(0, 90, 0) } },
			{ feedbackId: 'timer_state', options: { state: 'paused' }, style: { bgcolor: combineRgb(130, 90, 0) } },
			{ feedbackId: 'alert', options: { level: '1' }, style: { bgcolor: darkRed, color: white } },
			{ feedbackId: 'alert', options: { level: '2' }, style: { bgcolor: red, color: white } },
			{ feedbackId: 'timer_state', options: { state: 'finished' }, style: { bgcolor: red, color: white } },
			disconnectedFeedback,
		],
	}

	// Utility
	presets['timer-health'] = {
		type: 'button',
		category: 'Utility',
		name: 'Health check',
		style: {
			text: `🩺\nHEALTH`,
			size: '18',
			color: white,
			bgcolor: black,
		},
		steps: [
			{
				down: [{ actionId: 'health_check', options: {} }],
				up: [],
			},
		],
		feedbacks: [],
	}

	// Status button (no actions, just shows variables)
	// Note: variable token uses the instance label in Companion, so the user may need to adjust the prefix.
	presets['timer-status'] = {
		type: 'button',
		category: 'Utility',
		name: 'Status',
		style: {
			text: `STATUS\n$(simple-countdown:state)\n$(simple-countdown:last_message)`,
			size: '14',
			color: white,
			bgcolor: black,
		},
		steps: [],
		feedbacks: [
			{
				feedbackId: 'connected',
				style: {
					color: black,
					bgcolor: green,
				},
			},
			{
				feedbackId: 'disconnected',
				style: {
					color: white,
					bgcolor: red,
				},
			},
		],
	}

	self.setPresetDefinitions(presets)
}
