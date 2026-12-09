import { TableStatus } from "@prisma/client";

export function getReconciledTableStatus(input: {
  currentStatus: TableStatus;
  isActive: boolean;
  hasActiveOrder: boolean;
  hasApprovedReservation: boolean;
}): TableStatus {
  if (input.currentStatus === TableStatus.OUT_OF_SERVICE) {
    return input.currentStatus;
  }
  if (!input.isActive) return TableStatus.OUT_OF_SERVICE;
  if (input.hasActiveOrder) return TableStatus.OCCUPIED;
  if (input.hasApprovedReservation) return TableStatus.RESERVED;
  return TableStatus.AVAILABLE;
}
