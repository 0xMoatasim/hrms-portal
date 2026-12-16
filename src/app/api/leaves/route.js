import {
  handleCreateLeaveRequest,
  handleUpdateLeaveStatus,
} from "@/lib/leaveRequestsHandler";

export async function POST(request) {
  return handleCreateLeaveRequest(request);
}

export async function PATCH(request) {
  return handleUpdateLeaveStatus(request);
}
