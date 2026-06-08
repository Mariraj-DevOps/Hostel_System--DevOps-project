// Utility function to make requests between services
export const callService = async (url, options = {}) => {
  try {
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });

    if (!response.ok) {
      throw new Error(`Service error: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Service call error:', error);
    throw error;
  }
};

export const formatError = (error, statusCode = 500) => {
  return {
    error: error.message || 'Internal server error',
    status: statusCode,
  };
};
