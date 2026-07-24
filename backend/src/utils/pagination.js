// utils/pagination.js — Query Pagination Helper
const { DEFAULT_PAGE, DEFAULT_LIMIT, MAX_LIMIT } = require('./constants');

const paginate = (query) => {
  const page = Math.max(1, parseInt(query.page) || DEFAULT_PAGE);
  const limit = Math.min(MAX_LIMIT, parseInt(query.limit) || DEFAULT_LIMIT);
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

const buildSortOptions = (query) => {
  if (!query.sortBy) return { createdAt: -1 };
  const order = query.order === 'asc' ? 1 : -1;
  return { [query.sortBy]: order };
};

module.exports = { paginate, buildSortOptions };
