import interviewService from '../services/interview.service.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export const createInterview = asyncHandler(async (req, res) => {
  const result = await interviewService.createInterview(req.user._id, req.validatedBody);
  ApiResponse.created(result, 'Interview created with questions generated').send(res);
});

export const getInterviews = asyncHandler(async (req, res) => {
  const { page, limit, status, role, company, interviewType, sort } = req.query;
  const result = await interviewService.getInterviewHistory(req.user._id, {
    page: page || 1,
    limit: limit || 10,
    status,
    role,
    company,
    interviewType,
    sort: sort || '-createdAt',
  });
  ApiResponse.success(result, 'Interviews retrieved').send(res);
});

export const getInterview = asyncHandler(async (req, res) => {
  const result = await interviewService.getInterviewDetails(req.params.id, req.user._id);
  ApiResponse.success(result, 'Interview details retrieved').send(res);
});

export const startInterview = asyncHandler(async (req, res) => {
  const result = await interviewService.startInterview(req.params.id, req.user._id);
  ApiResponse.success(result, 'Interview started').send(res);
});

export const submitAnswer = asyncHandler(async (req, res) => {
  const result = await interviewService.submitAnswer(req.params.id, req.user._id, req.validatedBody);
  ApiResponse.success(result, 'Answer submitted and evaluated').send(res);
});

export const runCode = asyncHandler(async (req, res) => {
  const result = await interviewService.runCode(req.params.id, req.user._id, req.validatedBody);
  ApiResponse.success(result, 'Code executed in sandbox').send(res);
});

export const submitCode = asyncHandler(async (req, res) => {
  const result = await interviewService.submitCode(req.params.id, req.user._id, req.validatedBody);
  ApiResponse.success(result, 'Code executed and reviewed by AI').send(res);
});

export const submitFollowUp = asyncHandler(async (req, res) => {
  const result = await interviewService.submitFollowUpReply(req.params.id, req.user._id, req.validatedBody);
  ApiResponse.success(result, 'Follow-up response evaluated').send(res);
});

export const getNextQuestion = asyncHandler(async (req, res) => {
  const result = await interviewService.getNextQuestion(req.params.id, req.user._id);
  ApiResponse.success(result, 'Next question retrieved').send(res);
});

export const completeInterview = asyncHandler(async (req, res) => {
  const result = await interviewService.completeInterview(req.params.id, req.user._id);
  ApiResponse.success(result, 'Interview completed').send(res);
});

export const retryInterview = asyncHandler(async (req, res) => {
  const result = await interviewService.retryInterview(req.params.id, req.user._id);
  ApiResponse.created(result, 'New interview created from retry').send(res);
});

export const deleteInterview = asyncHandler(async (req, res) => {
  await interviewService.deleteInterview(req.params.id, req.user._id);
  ApiResponse.success(null, 'Interview deleted').send(res);
});
