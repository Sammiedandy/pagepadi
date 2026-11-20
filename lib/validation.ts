import { z } from 'zod'

const text = (max: number, label: string) =>
  z
    .string({ error: `${label} is required.` })
    .trim()
    .max(max, `${label} must be ${max} characters or fewer.`)

const requiredText = (max: number, label: string) => text(max, label).min(1, `${label} is required.`)
const page = (label: string) => z.number().int(`${label} must be a whole number.`).min(0, `${label} cannot be negative.`).max(100_000)

export const bookInput = z.object({
  title: requiredText(200, 'Book title'),
  author: text(120, 'Author').optional(),
  totalPages: z.number().int().min(1).max(100_000).nullable().optional(),
  currentPage: page('Current page').optional(),
})

export const profileUpdate = z
  .object({
    name: requiredText(80, 'Name').optional(),
    bio: text(160, 'Bio').optional(),
    location: text(80, 'Location').optional(),
    dailyTarget: z.number().int().min(1, 'Pick a daily target of at least 1.').max(1000).optional(),
    targetUnit: z.enum(['pages', 'minutes']).optional(),
    interests: z.array(requiredText(40, 'Interest')).max(12, 'Pick up to 12 interests.').optional(),
    timezone: text(64, 'Time zone').optional(),
    completeOnboarding: z.boolean().optional(),
    currentBook: bookInput.optional(),
  })
  .strict()

export const logSessionInput = z
  .object({
    startPage: page('Starting page').min(1, 'Starting page must be at least 1.'),
    endPage: page('Ending page').min(1, 'Ending page must be at least 1.'),
    minutes: z.number().int().min(1, 'Add a session length between 1 and 240 minutes.').max(240, 'Add a session length between 1 and 240 minutes.'),
    takeaway: text(500, 'Takeaway').optional(),
    isPublic: z.boolean().optional(),
  })
  .refine((v) => v.endPage > v.startPage, { message: 'Add an ending page after your starting page.' })

export const userTarget = z.object({ toUserId: requiredText(64, 'Reader') })
export const padiAction = z.object({ action: z.enum(['accept', 'decline', 'withdraw']) })
export const communityCreate = z.object({ name: requiredText(60, 'Community name'), currentBook: text(200, 'Book title').optional() })
export const communityJoin = z.object({ code: requiredText(32, 'Invite code') })
export const communityUpdate = z.object({ currentBook: requiredText(200, 'Book title') })
export const nominationInput = z.object({ title: requiredText(200, 'Book title'), author: text(120, 'Author').optional() })
export const voteInput = z.object({ nominationId: z.string().min(1).nullable() })
export const commentInput = z.object({ body: requiredText(500, 'Comment') })
export const pollAction =z.object({ action: z.enum(['close', 'open']) })
