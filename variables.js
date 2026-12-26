module.exports = function (self) {
	self.setVariableDefinitions([
		{ variableId: 'connected', name: 'Connected (true/false)' },
		{ variableId: 'state', name: 'Timer state (idle/running/paused/stopped/finished)' },
		{ variableId: 'remaining', name: 'Time remaining (HH:MM:SS)' },
		{ variableId: 'remaining_short', name: 'Time remaining (MM:SS, hours shown only when needed)' },
		{ variableId: 'remaining_hours', name: 'Time remaining – hours' },
		{ variableId: 'remaining_minutes', name: 'Time remaining – minutes' },
		{ variableId: 'remaining_seconds', name: 'Time remaining – seconds' },
		{ variableId: 'remaining_total_seconds', name: 'Time remaining – total seconds' },
		{ variableId: 'alert_level', name: 'Active alert (0 = none, 1, 2)' },
		{ variableId: 'message', name: 'Top message' },
		{ variableId: 'sub_message', name: 'Bottom message' },
		{ variableId: 'logo_visible', name: 'Logo visible (true/false)' },
		{ variableId: 'last_action', name: 'Last action sent' },
		{ variableId: 'supported_actions', name: 'Supported actions (from /api/health)' },
		{ variableId: 'last_message', name: 'Last status / error message' },
	])
}
