/** How round the clerk's hands are: 0 a real hand, 0.6 a storybook hand, 1 nearly a mitten. Everything follows from this one number: shape, grip and sleeve. */
export const ROUND: number = 1
/** A lighter touch of paint where a nail would be, 0 to 1. */
export const NAILS: number = 0
export const round = (real: number, soft: number) => real + (soft - real) * ROUND
