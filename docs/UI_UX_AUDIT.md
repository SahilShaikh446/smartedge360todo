# UI/UX Audit — SmartEdge Task360

**Date:** 2026-12-18  
**Scope:** Login, Founder Dashboard, Manager Dashboard, Employee Dashboard, Task Lists, Quick Add, Kanban, Calendar, Reports, Automation, Users.

## Issues Identified
1. **Typography:** Default system font lacked hierarchy; KPI numbers were not tabular; headings and task titles needed stronger weight/size contrast.
2. **Color & Sidebar:** Sidebar used plain white/slate instead of a deep navy (`#172554`) anchor with `#4F46E5` primary brand accent.
3. **Critical Task Highlighting:** P1 Critical tasks did not have a prominent `4px` red left border (`#B91C1C` / `#FEF2F2` / `#FCA5A5`) or a dedicated **Needs Immediate Attention** section at the top of the Founder Dashboard.
4. **Priority vs. Status Separation:** Priority and Status badges were rendered ad-hoc across components instead of using unified `PriorityIndicator`, `StatusIndicator`, and `DeadlineIndicator` components.
5. **Founder KPI Clickability:** KPI cards were static instead of clicking through to filtered task lists.

## Proposed Improvements
- Load **Plus Jakarta Sans** + **Inter** via `next/font/google`.
- Apply centralized Light (`#F5F7FB`, `#172554`, `#4F46E5`) and Dark (`#0B1120`, `#111827`, `#1E293B`) design tokens.
- Build `TaskIndicators.tsx` (`PriorityIndicator`, `StatusIndicator`, `DeadlineIndicator`) and apply across all views.
- Add **Needs Immediate Attention** section and clickable KPI cards to `ManagementDashboard.tsx`.
- Apply `4px` red left border and `#FEF2F2` background to active P1 Critical tasks in `EmployeeDashboard.tsx` and `TodoistTaskList.tsx`.
