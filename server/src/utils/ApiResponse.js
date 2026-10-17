class ApiResponse {
  constructor(statusCode, message, data = null) {
    this.success = statusCode < 400;
    this.message = message;
    this.data = data;
    this.statusCode = statusCode;
  }

  static success(data, message = 'Success', statusCode = 200) {
    return new ApiResponse(statusCode, message, data);
  }

  static created(data, message = 'Created successfully') {
    return new ApiResponse(201, message, data);
  }

  static noContent(message = 'Deleted successfully') {
    return new ApiResponse(204, message, null);
  }

  send(res) {
    const body = { success: this.success, message: this.message };
    if (this.data !== null && this.data !== undefined) {
      body.data = this.data;
    }
    return res.status(this.statusCode).json(body);
  }
}

export default ApiResponse;
