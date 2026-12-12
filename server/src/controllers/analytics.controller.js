import analyticsService from '../services/analytics.service.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getOverview = asyncHandler(async (req, res) => {
  const data = await analyticsService.getOverview(req.user._id);
  ApiResponse.success(data, 'Analytics overview retrieved').send(res);
});

export const getTrends = asyncHandler(async (req, res) => {
  const { limit } = req.query;
  const data = await analyticsService.getTrends(req.user._id, { limit });
  ApiResponse.success(data, 'Score trends retrieved').send(res);
});

export const getCompetencies = asyncHandler(async (req, res) => {
  const data = await analyticsService.getCompetencies(req.user._id);
  ApiResponse.success(data, 'Competency breakdown retrieved').send(res);
});

export const getRolePerformance = asyncHandler(async (req, res) => {
  const data = await analyticsService.getRolePerformance(req.user._id);
  ApiResponse.success(data, 'Role performance retrieved').send(res);
});

export const getDetailed = asyncHandler(async (req, res) => {
  const data = await analyticsService.getDetailedAnalytics(req.user._id);
  ApiResponse.success(data, 'Detailed analytics retrieved').send(res);
});
