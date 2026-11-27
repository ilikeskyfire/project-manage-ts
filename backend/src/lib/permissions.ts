/** 权限点（操作级） */
export const PERMISSIONS = {
  PROJECT_VIEW: 'project.view',
  PROJECT_MANAGE: 'project.manage',
  MEMBER_MANAGE: 'member.manage',
  PHASE_MANAGE: 'phase.manage',
  MILESTONE_MANAGE: 'milestone.manage',
  TASK_MANAGE: 'task.manage',
  BUG_CREATE: 'bug.create',
  BUG_VERIFY: 'bug.verify',
  DOC_MANAGE: 'doc.manage',
  DEVLOG_MANAGE: 'devlog.manage',
  TIME_MANAGE: 'time.manage',
  VERSION_MANAGE: 'version.manage',
} as const

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS]

const ALL: Permission[] = Object.values(PERMISSIONS)

/** 项目内角色 → 权限集合 */
export const ROLE_PERMISSIONS: Record<string, Permission[]> = {
  admin: ALL,
  developer: [
    PERMISSIONS.PROJECT_VIEW,
    PERMISSIONS.TASK_MANAGE,
    PERMISSIONS.BUG_CREATE,
    PERMISSIONS.DOC_MANAGE,
    PERMISSIONS.DEVLOG_MANAGE,
    PERMISSIONS.TIME_MANAGE,
  ],
  tester: [
    PERMISSIONS.PROJECT_VIEW,
    PERMISSIONS.TASK_MANAGE,
    PERMISSIONS.BUG_CREATE,
    PERMISSIONS.BUG_VERIFY,
    PERMISSIONS.DOC_MANAGE,
    PERMISSIONS.DEVLOG_MANAGE,
    PERMISSIONS.TIME_MANAGE,
  ],
  product: [
    PERMISSIONS.PROJECT_VIEW,
    PERMISSIONS.PHASE_MANAGE,
    PERMISSIONS.MILESTONE_MANAGE,
    PERMISSIONS.TASK_MANAGE,
    PERMISSIONS.BUG_CREATE,
    PERMISSIONS.DOC_MANAGE,
    PERMISSIONS.DEVLOG_MANAGE,
    PERMISSIONS.TIME_MANAGE,
  ],
}

/** 岗位 → 加入项目时的默认角色 */
export const JOB_DEFAULT_ROLE: Record<string, string> = {
  项目经理: 'admin',
  开发人员: 'developer',
  测试人员: 'tester',
  产品经理: 'product',
}

export const ROLE_LABELS: Record<string, string> = {
  admin: '管理员',
  developer: '开发',
  tester: '测试',
  product: '产品',
}

export function hasPermission(role: string | null | undefined, permission: Permission): boolean {
  if (!role) return false
  return (ROLE_PERMISSIONS[role] ?? []).includes(permission)
}
