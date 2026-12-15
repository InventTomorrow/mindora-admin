/**
 * Who can do what. The server enforces these rules on every request; the admin uses them
 * only to decide which controls to show. Add a permission when a screen needs it.
 */
export const STAFF_ROLES = ['SUPER_ADMIN', 'CONTENT_EDITOR', 'DESIGNER'] as const;

export type StaffRole = (typeof STAFF_ROLES)[number];

const GRANTS = {
  'team.manage': ['SUPER_ADMIN'],
  'users.manage': ['SUPER_ADMIN'],
  'billing.manage': ['SUPER_ADMIN'],
  'settings.manage': ['SUPER_ADMIN'],
  'categories.manage': ['SUPER_ADMIN', 'CONTENT_EDITOR'],
  'books.manage': ['SUPER_ADMIN', 'CONTENT_EDITOR'],
  // Colours, images and motion of visual cards. Their words need books.manage
  'visuals.design': ['SUPER_ADMIN', 'CONTENT_EDITOR', 'DESIGNER'],
  'content.approve': ['SUPER_ADMIN'],
  'reviews.moderate': ['SUPER_ADMIN']
} as const satisfies Record<string, readonly StaffRole[]>;

export type Permission = keyof typeof GRANTS;

export function can(role: StaffRole, permission: Permission) {
  return (GRANTS[permission] as readonly StaffRole[]).includes(role);
}

export const ROLE_LABELS: Record<StaffRole, string> = {
  SUPER_ADMIN: 'Super Admin',
  CONTENT_EDITOR: 'Content Editor',
  DESIGNER: 'Designer'
};

export const ROLE_DESCRIPTIONS: Record<StaffRole, string> = {
  SUPER_ADMIN: 'Manages the team, approves and publishes.',
  CONTENT_EDITOR: 'Manages books, writes cards, submits for review.',
  DESIGNER: 'Edits layouts and visuals, submits for review.'
};
