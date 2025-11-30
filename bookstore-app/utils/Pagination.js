// ┌─────────────────────────────────────────────────────────────────────────┐
// │ PAGINATION UTILITY - Calculates pagination metadata                    │
// │                                                                          │
// │ Purpose: Provides reusable pagination logic for list views             │
// │          Calculates skip/limit values and pagination info               │
// │                                                                          │
// │ Usage:                                                                  │
// │   const pagination = getPagination(req.query.page, req.query.limit, totalItems); │
// │   const books = await Book.find({}).skip(pagination.skip).limit(pagination.itemsPerPage); │
// └─────────────────────────────────────────────────────────────────────────┘

/**
 * Calculates pagination metadata and MongoDB skip/limit values
 * 
 * @param {number|string} page - Current page number (from query params, default: 1)
 * @param {number|string} limit - Items per page (from query params, default: 4)
 * @param {number} totalItems - Total number of items in the collection
 * @returns {Object} Pagination metadata object
 */
exports.getPagination = (page, limit, totalItems) => {
  // Parse and validate page number
  const currentPage = Math.max(1, parseInt(page) || 1);
  
  // Parse and validate items per page (default: 4, max: 50)
  const itemsPerPage = Math.min(50, Math.max(1, parseInt(limit) || 4));
  
  // Calculate total pages
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  
  // Calculate skip value for MongoDB queries
  const skip = (currentPage - 1) * itemsPerPage;
  
  // Calculate page range for display (show pages around current page)
  const pageRange = 2; // Show 2 pages before and after current page
  const startPage = Math.max(1, currentPage - pageRange);
  const endPage = Math.min(totalPages, currentPage + pageRange);
  
  // Generate array of page numbers to display
  const pages = [];
  for (let i = startPage; i <= endPage; i++) {
    pages.push(i);
  }
  
  return {
    currentPage,
    itemsPerPage,
    totalPages,
    totalItems,
    skip,
    limit: itemsPerPage, // Alias for MongoDB limit
    hasNext: currentPage < totalPages,
    hasPrev: currentPage > 1,
    nextPage: currentPage < totalPages ? currentPage + 1 : null,
    prevPage: currentPage > 1 ? currentPage - 1 : null,
    startPage,
    endPage,
    pages, // Array of page numbers to display
  };
};

/**
 * Generates pagination URL with query parameters
 * 
 * @param {string} baseUrl - Base URL (e.g., '/', '/users/profile/123')
 * @param {number} page - Page number
 * @param {number} limit - Items per page
 * @param {Object} additionalParams - Additional query parameters to preserve
 * @returns {string} Full URL with query parameters
 */
exports.getPaginationUrl = (baseUrl, page, limit, additionalParams = {}) => {
  const params = new URLSearchParams();
  params.set('page', page);
  if (limit && limit !== 4) { // Only include limit if it's not the default
    params.set('limit', limit);
  }
  
  // Add any additional query parameters
  Object.keys(additionalParams).forEach(key => {
    if (additionalParams[key] !== undefined && additionalParams[key] !== null) {
      params.set(key, additionalParams[key]);
    }
  });
  
  const queryString = params.toString();
  const url = queryString ? `${baseUrl}?${queryString}` : baseUrl;
  
  // Add hash anchor for homepage to scroll to books section
  if (baseUrl === '/') {
    return `${url}#books-section`;
  }
  
  return url;
};

