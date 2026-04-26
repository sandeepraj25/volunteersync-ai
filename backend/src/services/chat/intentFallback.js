function normalize(s) {
  return String(s || '').toLowerCase().trim();
}

function fallbackParseIntent(text) {
  const t = normalize(text);

  if (t.includes('high urgency') || t.includes('urgent tasks')) {
    return { action: 'highUrgencyTasks', params: { limit: 10 } };
  }

  if (t.includes('shortage') && (t.includes('city') || t.includes('cities') || t.includes('where'))) {
    return { action: 'cityShortage', params: { limit: 10 } };
  }

  if (t.includes('supply') || (t.includes('demand') && t.includes('volunteer'))) {
    return { action: 'supplyVsDemand', params: {} };
  }

  if (t.includes('best volunteers') || t.includes('recommend volunteers') || t.includes('volunteers for this task')) {
    const mode = t.includes('ai') ? 'ai' : 'rule';
    return { action: 'taskRecommendations', params: { limit: 5, mode } };
  }

  return {
    action: 'help',
    params: {
      question: 'I can help with task recommendations, high urgency tasks, supply vs demand, and city shortages. What would you like to see?',
      examples: [
        'Show high urgency tasks',
        'Which city has shortage?',
        'Which volunteers are best for task <taskId>?',
        'Which volunteers are best for the task titled "Lake Cleanup Drive"?',
      ],
    },
  };
}

module.exports = { fallbackParseIntent };
