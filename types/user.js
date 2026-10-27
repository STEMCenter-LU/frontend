// mirrors common/model/user.ts in the backend (account service)
// passwordHash is never returned by the api so it's left out here

export const USER_ROLES = ['student', 'moderator', 'admin'];

/**
 * @typedef {'student' | 'moderator' | 'admin'} UserRole
 */

/**
 * @typedef {Object} UserRating
 * @property {number} average - 0 to 5
 * @property {number} count
 */

/**
 * @typedef {Object} User
 * @property {string} _id
 * @property {string} email
 * @property {boolean} emailVerified
 * @property {string} firstName
 * @property {string} lastName
 * @property {string} [lastLoginAt] - ISO date
 * @property {UserRole[]} roles
 * @property {boolean} suspended
 * @property {string} [suspendedUntil] - ISO date
 * @property {string} [suspensionReason]
 * @property {string} [school] - School id
 * @property {string} [program] - Program id
 * @property {string[]} courses - Course ids
 * @property {number} [startStudyYear]
 * @property {number} [endStudyYear]
 * @property {string} [avatarUrl]
 * @property {string} [bio]
 * @property {UserRating} rating
 * @property {boolean} isAlumni - computed by the api, not stored
 * @property {string} createdAt - ISO date
 * @property {string} updatedAt - ISO date
 */

export {};
