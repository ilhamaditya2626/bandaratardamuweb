import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FeedbackClientService } from "@/services/client/feedback.client";

export function useGetFeedback(page = 1, limit = 50) {
  return useQuery({
    queryKey: ["admin-feedback", page, limit],
    queryFn: () => FeedbackClientService.getFeedback(page, limit),
  });
}

export function useDeleteFeedback(options?: {
  onSuccess?: () => void;
  onError?: (error: Error) => void;
}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => FeedbackClientService.deleteFeedback(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-feedback"] });
      options?.onSuccess?.();
    },
    onError: (error: Error) => {
      options?.onError?.(error);
    },
  });
}

export function useMarkFeedbackHandled(options?: {
  onSuccess?: () => void;
  onError?: (error: Error) => void;
}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => FeedbackClientService.markHandled(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-feedback"] });
      options?.onSuccess?.();
    },
    onError: (error: Error) => {
      options?.onError?.(error);
    },
  });
}

export function useSetFeedbackVisibility(options?: { onError?: (error: Error) => void }) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, hide }: { id: string; hide: boolean }) => FeedbackClientService.setVisibility(id, hide),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-feedback"] }),
    onError: (error: Error) => options?.onError?.(error),
  });
}
