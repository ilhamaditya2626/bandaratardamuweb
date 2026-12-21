import { ApiClient } from "@/lib/api-client";

export interface FeedbackSubmission {
  id: string;
  name: string;
  message: string;
  status: string;
  ditangani_oleh_nama: string | null;
  created_at: string;
}

export interface FeedbackPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export const FeedbackClientService = {
  getFeedback: (page = 1, limit = 50) =>
    ApiClient.get<{
      success: boolean;
      data: FeedbackSubmission[];
      pagination: FeedbackPagination;
    }>(`/admin/feedback?page=${page}&limit=${limit}`),

  markHandled: (id: string) =>
    ApiClient.post<{ success: boolean; data: FeedbackSubmission }>('/admin/feedback', { id }),

  setVisibility: (id: string, hide: boolean) =>
    ApiClient.post<{ success: boolean }>("/admin/feedback", { id, action: hide ? "hide" : "unhide" }),

  deleteFeedback: (id: string) =>
    ApiClient.post<{ success: boolean; data: { id: string } }>("/admin/feedback/delete", { id }),
};
