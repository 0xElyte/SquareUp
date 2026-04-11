"use client";

import { useWriteContract, useWaitForTransactionReceipt, useSimulateContract } from "wagmi";
import { parseEther } from "viem";
import { toast } from "react-toastify";
import { CONTRACTS, Action } from "@/lib/contracts";
import { decodeContractError } from "@/lib/errorDecoder";

// ---------------------------------------------------------------------------
// useCreateMatch
// Sends msg.value = stake to escrow and opens a new match.
// ---------------------------------------------------------------------------
export function useCreateMatch() {
  const { writeContractAsync, data: hash, isPending, error } = useWriteContract();

  async function createMatch(stakeEth: string) {
    try {
      await writeContractAsync({
        ...CONTRACTS.core,
        functionName: "createMatch",
        value: parseEther(stakeEth),
      });
      toast.success("Match created!");
    } catch (err) {
      toast.error(decodeContractError(err));
    }
  }

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  return { createMatch, hash, isPending, isConfirming, isSuccess, error };
}

// ---------------------------------------------------------------------------
// useJoinMatch
// Joins an existing Open match with the same stake amount as the creator.
// ---------------------------------------------------------------------------
export function useJoinMatch() {
  const { writeContractAsync, data: hash, isPending, error } = useWriteContract();

  async function joinMatch(matchId: `0x${string}`, stakeWei: bigint) {
    try {
      await writeContractAsync({
        ...CONTRACTS.core,
        functionName: "joinMatch",
        args: [matchId],
        value: stakeWei,
      });
      toast.success("Joined match!");
    } catch (err) {
      toast.error(decodeContractError(err));
    }
  }

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  return { joinMatch, hash, isPending, isConfirming, isSuccess, error };
}

// ---------------------------------------------------------------------------
// useCancelMatch
// Cancels an unmatched Open match after the CANCEL_WINDOW has elapsed.
// ---------------------------------------------------------------------------
export function useCancelMatch() {
  const { writeContractAsync, data: hash, isPending, error } = useWriteContract();

  async function cancelMatch(matchId: `0x${string}`) {
    try {
      await writeContractAsync({
        ...CONTRACTS.core,
        functionName: "cancelMatch",
        args: [matchId],
      });
      toast.success("Match cancelled.");
    } catch (err) {
      toast.error(decodeContractError(err));
    }
  }

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  return { cancelMatch, hash, isPending, isConfirming, isSuccess, error };
}

// ---------------------------------------------------------------------------
// useCommitAction
//
// CURRENT CONTRACT: sends the action in plaintext.
// Secrecy is UX-level only — both players submit during the same timed window
// and the UI does not expose the opponent's pending selection.
//
// FUTURE (commit-reveal): when the contract supports it, this hook will:
//   1. Generate a cryptographically random salt via crypto.getRandomValues
//   2. Compute commitment = keccak256(encodePacked([action, salt]))
//   3. Submit only the commitment hash (action is unreadable from chain)
//   4. Persist the salt locally so revealAction can use it in the next phase
//
// The hook API (commitAction(matchId, action)) stays the same regardless,
// so no consumer changes will be needed when commit-reveal is wired in.
// ---------------------------------------------------------------------------
export function useCommitAction() {
  const { writeContractAsync, data: hash, isPending, error } = useWriteContract();

  async function commitAction(matchId: `0x${string}`, action: Action) {
    if (action === Action.None) throw new Error("Cannot commit None action");
    try {
      await writeContractAsync({
        ...CONTRACTS.core,
        functionName: "commitAction",
        args: [matchId, action],
      });
    } catch (err) {
      toast.error(decodeContractError(err));
    }
  }

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  return { commitAction, hash, isPending, isConfirming, isSuccess, error };
}

// ---------------------------------------------------------------------------
// useSimulateCommitAction
// Dry-runs commitAction to surface revert reasons before submitting.
// Useful for detecting AlreadyCommitted or MatchNotActive before the tx.
// ---------------------------------------------------------------------------
export function useSimulateCommitAction(
  matchId: `0x${string}` | undefined,
  action: Action | undefined
) {
  return useSimulateContract({
    ...CONTRACTS.core,
    functionName: "commitAction",
    args: matchId && action ? [matchId, action] : undefined,
    query: {
      enabled: !!matchId && !!action, // Action.None === 0, so !!action already excludes it
    },
  });
}

