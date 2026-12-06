import type { PackId, PackInput, QuestId } from "@sendquest/shared/pack";
import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { completeQuest, createPack, deletePack, fetchPack, updatePack } from "./api.ts";

export const packQuery = (id: PackId, token: string | null = null) =>
  queryOptions({
    queryKey: ["pack", id, token ? "editor" : "player"],
    queryFn: () => fetchPack(id, token),
    refetchInterval: 20_000,
  });

export function useCompleteQuest(id: PackId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (questId: QuestId) => completeQuest(id, questId),
    onSuccess: (pack) => queryClient.setQueryData(packQuery(id).queryKey, pack),
  });
}

export function useCreatePack() {
  return useMutation({ mutationFn: (input: PackInput) => createPack(input) });
}

type Update = { id: PackId; token: string; version: string; input: PackInput };

export function useUpdatePack() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, token, version, input }: Update) => updatePack(id, token, version, input),
    onSuccess: (pack, { id, token }) =>
      queryClient.setQueryData(packQuery(id, token).queryKey, pack),
  });
}

export function useDeletePack() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, token }: { id: PackId; token: string }) => deletePack(id, token),
    onSuccess: (_, { id }) => queryClient.removeQueries({ queryKey: ["pack", id] }),
  });
}
