export function isCurrentStaffSession(
  sessionUpdatedAt: string | undefined,
  user: { isActive: boolean; updatedAt: Date } | null
): boolean {
  return Boolean(
    user &&
      user.isActive &&
      sessionUpdatedAt &&
      sessionUpdatedAt === user.updatedAt.toISOString()
  );
}
