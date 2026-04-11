import {
  BaseError,
  ContractFunctionRevertedError,
  UserRejectedRequestError,
} from "viem";

// ---------------------------------------------------------------------------
// Human-readable messages for every custom error in SquareUpCore
// ---------------------------------------------------------------------------
const CONTRACT_ERRORS: Record<string, string> = {
  ActiveMatchExists:           "You already have an active match.",
  AlreadyCommitted:            "You've already committed your action this round.",
  CannotJoinOwnMatch:          "You can't join your own match.",
  InvalidAction:               "Invalid action selected.",
  InvalidMatchId:              "Match not found.",
  InvalidStake:                "Stake amount is invalid — check the minimum and that it matches the creator's.",
  MatchNotActive:              "This match is no longer active.",
  MatchNotCancellable:         "Match can't be cancelled yet — wait for the cancel window.",
  MatchNotOpen:                "This match is no longer open.",
  NotAPlayer:                  "You're not a player in this match.",
  OwnableInvalidOwner:         "Invalid owner address.",
  OwnableUnauthorizedAccount:  "You're not authorised to call this.",
  ReentrancyGuardReentrantCall:"Reentrant call detected.",
  SettlementError:             "Settlement failed — please contact support.",
  TransferFailed:              "ETH transfer failed — check your balance.",
  WinnerHasBeenPaid:           "Winner has already been paid.",
};

// ---------------------------------------------------------------------------
// decodeContractError
//
// Walks the viem error chain to extract a friendly message:
//   1. User rejected  → friendly "rejected" message
//   2. ContractFunctionRevertedError with a known custom error name → mapped string
//   3. ContractFunctionRevertedError with a string reason → the raw reason
//   4. Any other BaseError  → short message
//   5. Unknown               → generic fallback
// ---------------------------------------------------------------------------
export function decodeContractError(err: unknown): string {
  if (!(err instanceof BaseError)) {
    if (err instanceof Error) return err.message;
    return "An unexpected error occurred.";
  }

  // User explicitly rejected the transaction in their wallet
  if (err.walk((e) => e instanceof UserRejectedRequestError)) {
    return "Transaction rejected.";
  }

  // Walk the cause chain looking for a ContractFunctionRevertedError
  const revert = err.walk(
    (e) => e instanceof ContractFunctionRevertedError
  ) as ContractFunctionRevertedError | null;

  if (revert) {
    const name = revert.data?.errorName;
    if (name && CONTRACT_ERRORS[name]) return CONTRACT_ERRORS[name];
    if (revert.reason) return revert.reason;
    if (name) return `Contract error: ${name}`;
  }

  // Surface the shortest human-readable message viem can give us
  return err.shortMessage ?? err.message;
}
