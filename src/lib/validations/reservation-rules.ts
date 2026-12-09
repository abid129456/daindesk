export interface ReservationInterval {
  reservationAt: Date;
  durationMinutes: number;
}

export function hasSufficientTableCapacity(
  capacity: number,
  partySize: number
): boolean {
  return Number.isInteger(capacity) && Number.isInteger(partySize) && capacity >= partySize && partySize > 0;
}

export function hasReservationTimeConflict(
  candidate: ReservationInterval,
  existingBookings: ReservationInterval[]
): boolean {
  const candidateStart = candidate.reservationAt.getTime();
  const candidateEnd = candidateStart + candidate.durationMinutes * 60_000;
  return existingBookings.some((booking) => {
    const bookingStart = booking.reservationAt.getTime();
    const bookingEnd = bookingStart + booking.durationMinutes * 60_000;
    return bookingStart < candidateEnd && bookingEnd > candidateStart;
  });
}
