// utils/apiResponse.js — Standardized API Response Format
const apiResponse = (success, message, data = null, meta = null) => {
  const response = { success, message };
  if (data !== null) response.data = data;
  if (meta !== null) response.meta = meta;
  return response;
};

const paginatedResponse = (data, total, page, limit) => ({
  success: true,
  data,
  meta: {
    total,
    page: parseInt(page),
    limit: parseInt(limit),
    totalPages: Math.ceil(total / limit),
    hasNextPage: page * limit < total,
    hasPrevPage: page > 1,
  },
});

const errorResponse = (message, errors = null, code = null) => {
  const res = { success: false, message };
  if (errors) res.errors = errors;
  if (code) res.code = code;
  return res;
};

module.exports = { apiResponse, paginatedResponse, errorResponse };
