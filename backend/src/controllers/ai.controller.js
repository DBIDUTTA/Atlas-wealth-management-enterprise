// controllers/ai.controller.js
const { askPortfolioQuestion } = require('../services/ai.service');
const { apiResponse, errorResponse } = require('../utils/apiResponse');

exports.ask = async (req, res) => {
  const { portfolioId, question } = req.body;
  if (!portfolioId || !question) {
    return res.status(400).json(errorResponse('portfolioId and question are required'));
  }
  if (question.length > 500) {
    return res.status(400).json(errorResponse('Question must be under 500 characters'));
  }
  const result = await askPortfolioQuestion(portfolioId, question, req.organizationId);
  res.json(apiResponse(true, 'AI Copilot response', result));
};
