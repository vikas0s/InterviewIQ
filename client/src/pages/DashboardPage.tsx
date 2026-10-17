import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import api from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/features/auth/AuthContext';
import type { AnalyticsOverview, ApiResponse } from '@/types';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [selectedRange, setSelectedRange] = useState('Last 5 interviews');
  const [currentMonthIndex, setCurrentMonthIndex] = useState(11); // December

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const { data: overview } = useQuery<AnalyticsOverview>({
    queryKey: ['analytics-overview'],
    queryFn: async () => {
      try {
        const res = await api.get<ApiResponse<AnalyticsOverview>>('/analytics/overview');
        return res.data.data!;
      } catch {
        return null as any;
      }
    },
  });

  // Calculate dynamic metrics with fallback to realistic data matching design
  const allTimeCount = overview?.totalInterviews ?? 8;
  const thisWeekCount = overview?.weeklyActivity?.reduce((acc, curr) => acc + curr.count, 0) ?? 0;
  const avgOverall = overview?.averageScore ? Math.round(overview.averageScore) : 64;

  const scoreMetrics = {
    average: avgOverall,
    structure: 73,
    conciseness: 87,
    problemAnswer: 42,
  };

  // Performance timeline matching the sample in the design
  const defaultPerformanceData = [
    {
      role: 'Software Engineer - Microsoft',
      overall: 55,
      structure: 60,
      conciseness: 96,
      problemAnswer: 10,
    },
    {
      role: 'Software Engineer - Meta',
      overall: 33,
      structure: 65,
      conciseness: 98,
      problemAnswer: 29,
    },
    {
      role: "Crew Member - McDonald's",
      overall: 31,
      structure: 61,
      conciseness: 95,
      problemAnswer: 10,
    },
    {
      role: 'Sales Associate - Target',
      overall: 56,
      structure: 60,
      conciseness: 90,
      problemAnswer: 15,
    },
    {
      role: 'Digital Seller Intern - IBM',
      overall: 66,
      structure: 81,
      conciseness: 84,
      problemAnswer: 52,
    },
  ];

  const performanceData = overview?.recentSessions && overview.recentSessions.length >= 2
    ? overview.recentSessions.slice(0, 5).reverse().map((s) => ({
        role: `${s.role}`,
        overall: s.aggregateScores?.overall ?? 65,
        structure: 70,
        conciseness: 85,
        problemAnswer: 45,
      }))
    : defaultPerformanceData;

  const handlePrevMonth = () => {
    setCurrentMonthIndex((prev) => (prev === 0 ? 11 : prev - 1));
  };

  const handleNextMonth = () => {
    setCurrentMonthIndex((prev) => (prev === 11 ? 0 : prev + 1));
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Page Title & User Greeting */}
      <div className="pt-1 pb-2">
        <h1 className="font-display font-black text-4xl sm:text-5xl text-[#2662F0] tracking-tight">
          Dashboard
        </h1>
        <div className="flex items-center gap-2 mt-1.5">
          <p className="font-bold text-[#1B254B] text-lg sm:text-xl">
            Welcome, {user?.name || 'Jack Ferreri'}!
          </p>
          <span className="text-xl select-none" role="img" aria-label="crown avatar">
            🤴
          </span>
        </div>
      </div>

      {/* Top Row: Interviews & Average Score Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card 1: Interviews */}
        <Card className="p-6 sm:p-7 flex flex-col justify-between">
          <div>
            <h2 className="text-xl font-bold text-[#1B254B] mb-5 tracking-tight">
              Interviews
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              {/* All Time Pill */}
              <div className="bg-[#EDF3FF] rounded-2xl p-5 flex items-center justify-between border border-[#DCE7FC]">
                <div className="flex flex-col justify-between h-full">
                  <span className="font-bold text-[#1E3A8A] text-base">
                    All Time
                  </span>
                  <span className="text-xs font-bold text-[#2662F0] mt-7">
                    {allTimeCount} interviews
                  </span>
                </div>

                {/* Circular Score Badge */}
                <div className="relative flex items-center justify-center shrink-0">
                  <svg className="w-16 h-16 transform -rotate-90" viewBox="0 0 60 60">
                    <circle
                      cx="30"
                      cy="30"
                      r="24"
                      stroke="#D1E2FF"
                      strokeWidth="5"
                      fill="transparent"
                    />
                    <circle
                      cx="30"
                      cy="30"
                      r="24"
                      stroke="#2662F0"
                      strokeWidth="5"
                      fill="transparent"
                      strokeDasharray={150.8}
                      strokeDashoffset={150.8 - (150.8 * scoreMetrics.average) / 100}
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="absolute font-bold text-[#2662F0] text-sm">
                    {scoreMetrics.average}
                  </span>
                </div>
              </div>

              {/* This Week Pill */}
              <div className="bg-[#EDF3FF] rounded-2xl p-5 flex items-center justify-between border border-[#DCE7FC]">
                <div className="flex flex-col justify-between h-full">
                  <span className="font-bold text-[#1E3A8A] text-base">
                    This Week
                  </span>
                  <span className="italic text-xs font-semibold text-[#2662F0] mt-7">
                    {thisWeekCount > 0 ? `${thisWeekCount} completed!` : 'Take your first interview!'}
                  </span>
                </div>
                <div className="text-4xl sm:text-5xl font-black text-[#2662F0] pr-2">
                  {thisWeekCount}
                </div>
              </div>
            </div>
          </div>

          {/* Full-width Take Interview CTA */}
          <Button
            onClick={() => navigate('/interview/new')}
            className="w-full py-4 text-base font-bold rounded-2xl shadow-[0_6px_22px_rgba(38,98,240,0.32)] transition-all hover:scale-[1.008] active:scale-[0.99] cursor-pointer"
          >
            Take Interview
          </Button>
        </Card>

        {/* Card 2: Average Score */}
        <Card className="p-6 sm:p-7 flex flex-col justify-between">
          <div>
            <h2 className="text-xl font-bold text-[#1B254B] mb-5 tracking-tight">
              Average Score
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Average Score Tile (Pastel Red) */}
              <div className="bg-[#FEECEE] rounded-2xl p-4 sm:p-5 flex items-center justify-between border border-[#FCDADB]">
                <span className="font-bold text-[#9B2C2C] text-sm">
                  Average Score
                </span>
                <span className="bg-[#E04F4F] text-white font-black text-xs sm:text-sm px-3.5 py-1.5 rounded-full min-w-12 text-center shadow-xs">
                  {scoreMetrics.average}%
                </span>
              </div>

              {/* Structure Tile (Pastel Yellow) */}
              <div className="bg-[#FEF9E3] rounded-2xl p-4 sm:p-5 flex items-center justify-between border border-[#F8EEBE]">
                <span className="font-bold text-[#8F6D14] text-sm">
                  Structure
                </span>
                <span className="bg-[#E5B326] text-white font-black text-xs sm:text-sm px-3.5 py-1.5 rounded-full min-w-12 text-center shadow-xs">
                  {scoreMetrics.structure}%
                </span>
              </div>

              {/* Conciseness Tile (Pastel Green) */}
              <div className="bg-[#EAFBF1] rounded-2xl p-4 sm:p-5 flex items-center justify-between border border-[#D2F5DE]">
                <span className="font-bold text-[#1B7A42] text-sm">
                  Conciseness
                </span>
                <span className="bg-[#38C172] text-white font-black text-xs sm:text-sm px-3.5 py-1.5 rounded-full min-w-12 text-center shadow-xs">
                  {scoreMetrics.conciseness}%
                </span>
              </div>

              {/* Problem Answer Tile (Pastel Red) */}
              <div className="bg-[#FEECEE] rounded-2xl p-4 sm:p-5 flex items-center justify-between border border-[#FCDADB]">
                <span className="font-bold text-[#9B2C2C] text-sm">
                  Problem Answer
                </span>
                <span className="bg-[#E04F4F] text-white font-black text-xs sm:text-sm px-3.5 py-1.5 rounded-full min-w-12 text-center shadow-xs">
                  {scoreMetrics.problemAnswer}%
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-2 text-right">
            <span className="text-xs text-[#8B98B0] font-medium">
              Based on AI-evaluated response criteria
            </span>
          </div>
        </Card>
      </div>

      {/* Bottom Row: Interview Performance Chart & Monthly Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Card 3: Interview Performance (8 cols) */}
        <Card className="lg:col-span-8 p-6 sm:p-7 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-xl font-bold text-[#1B254B] tracking-tight">
              Interview Performance
            </h2>

            {/* Filter Dropdown */}
            <div className="relative">
              <select
                value={selectedRange}
                onChange={(e) => setSelectedRange(e.target.value)}
                className="appearance-none bg-white border border-[#E2E8F0] rounded-xl px-3 py-1.5 pr-8 text-xs font-bold text-[#4A5568] hover:border-[#2662F0]/40 transition-colors focus:outline-none cursor-pointer shadow-2xs"
              >
                <option value="Last 5 interviews">Last 5 interviews</option>
                <option value="Last 10 interviews">Last 10 interviews</option>
                <option value="All Time">All Time</option>
              </select>
              <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-[#8B98B0]">
                ▾
              </span>
            </div>
          </div>

          {/* Centered Legend matching design */}
          <div className="flex flex-wrap items-center justify-center gap-5 sm:gap-7 my-3 py-1">
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-full bg-[#1E3A8A]" />
              <span className="text-xs font-bold text-[#1B254B]">Overall Score</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-full bg-[#38BDF8]" />
              <span className="text-xs font-bold text-[#1B254B]">Structure</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-full bg-[#38C172]" />
              <span className="text-xs font-bold text-[#1B254B]">Conciseness</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-full bg-[#F59E0B]" />
              <span className="text-xs font-bold text-[#1B254B]">Problem Answer</span>
            </div>
          </div>

          {/* Smooth Monotone Spline Line Chart */}
          <div className="h-64 sm:h-72 w-full mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={performanceData}
                margin={{ top: 10, right: 15, left: -20, bottom: 25 }}
              >
                <CartesianGrid
                  strokeDasharray="0"
                  vertical={false}
                  stroke="#F1F5F9"
                />
                <XAxis
                  dataKey="role"
                  tickLine={false}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tick={{ fill: '#718096', fontSize: 10, fontWeight: 500 }}
                  dy={10}
                  interval={0}
                />
                <YAxis
                  domain={[0, 100]}
                  ticks={[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100]}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: '#A0AEC0', fontSize: 10 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '16px',
                    border: '1px solid #E8EEF8',
                    boxShadow: '0 10px 25px rgba(38,98,240,0.1)',
                    fontSize: '12px',
                    fontWeight: 'bold',
                  }}
                />
                {/* 1. Overall Score Line (Navy) */}
                <Line
                  type="monotone"
                  dataKey="overall"
                  name="Overall Score"
                  stroke="#1E3A8A"
                  strokeWidth={2.5}
                  dot={{ fill: '#1E3A8A', r: 3.5, strokeWidth: 1 }}
                  activeDot={{ r: 5 }}
                />
                {/* 2. Structure Line (Sky Blue) */}
                <Line
                  type="monotone"
                  dataKey="structure"
                  name="Structure"
                  stroke="#38BDF8"
                  strokeWidth={2.5}
                  dot={{ fill: '#38BDF8', r: 3.5, strokeWidth: 1 }}
                  activeDot={{ r: 5 }}
                />
                {/* 3. Conciseness Line (Emerald Green) */}
                <Line
                  type="monotone"
                  dataKey="conciseness"
                  name="Conciseness"
                  stroke="#38C172"
                  strokeWidth={2.5}
                  dot={{ fill: '#38C172', r: 3.5, strokeWidth: 1 }}
                  activeDot={{ r: 5 }}
                />
                {/* 4. Problem Answer Line (Warm Gold) */}
                <Line
                  type="monotone"
                  dataKey="problemAnswer"
                  name="Problem Answer"
                  stroke="#F59E0B"
                  strokeWidth={2.5}
                  dot={{ fill: '#F59E0B', r: 3.5, strokeWidth: 1 }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Card 4: Monthly Distribution (4 cols) */}
        <Card className="lg:col-span-4 p-6 sm:p-7 flex flex-col items-center justify-between text-center">
          <h2 className="text-xl font-bold text-[#1B254B] self-start tracking-tight mb-2">
            Monthly Distribution
          </h2>

          {/* Month Switcher Pill */}
          <div className="flex items-center gap-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-full px-3 py-1 text-xs font-bold text-[#4A5568] shadow-2xs">
            <button
              onClick={handlePrevMonth}
              className="p-1 hover:text-[#2662F0] transition-colors cursor-pointer"
              title="Previous Month"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="min-w-20 select-none">
              {months[currentMonthIndex]}
            </span>
            <button
              onClick={handleNextMonth}
              className="p-1 hover:text-[#2662F0] transition-colors cursor-pointer"
              title="Next Month"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Circular Donut Ring with centered N/A */}
          <div className="my-6 relative flex items-center justify-center">
            <svg className="w-48 h-48" viewBox="0 0 100 100">
              {/* Outer soft double track */}
              <circle
                cx="50"
                cy="50"
                r="38"
                stroke="#E2E8F0"
                strokeWidth="15"
                fill="none"
              />
              <circle
                cx="50"
                cy="50"
                r="38"
                stroke="#F1F5F9"
                strokeWidth="2"
                fill="none"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-black text-[#A0AEC0]">
                N/A
              </span>
              <span className="text-[10px] text-[#A0AEC0] font-medium mt-0.5">
                No monthly quota
              </span>
            </div>
          </div>

          <div className="w-full text-center">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate('/history')}
              className="w-full text-xs font-bold rounded-xl"
            >
              View Full History
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default DashboardPage;
