function errorHandler(err, req, res, next) {
  console.error('Error:', err);

  // 默认错误
  let statusCode = 500;
  let message = '服务器内部错误';

  // 根据错误类型设置状态码和消息
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = err.message || '参数验证失败';
  } else if (err.name === 'UnauthorizedError') {
    statusCode = 401;
    message = err.message || '未授权';
  } else if (err.code === 'SQLITE_CONSTRAINT') {
    statusCode = 400;
    message = '数据约束冲突';
  }

  res.status(statusCode).json({
    error: message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
}

module.exports = errorHandler;
