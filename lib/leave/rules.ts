/**
 * Every legal number used by the calculator, in one place.
 *
 * Source: Ligji Nr. 03/L-212 i Punës (Gazeta Zyrtare Nr. 90, 01.12.2010),
 * https://gzk.rks-gov.net/ActDocumentDetail.aspx?ActID=2735
 * Amended by Laws 08/L-142 and 08/L-283 (2024). We assume those amendments do
 * not change the leave rules below (see docs/leave-rules.md).
 *
 * Holidays: Ligji Nr. 03/L-064 për Festat Zyrtare (see holidays.ts).
 */

// ---------------------------------------------------------------------------
// Annual leave (pushimi vjetor)
// ---------------------------------------------------------------------------

/** Art. 32(1): at least 4 weeks = 20 working days of paid annual leave per year. */
export const ANNUAL_LEAVE_BASE_DAYS = 20;

/** Art. 32(2): +1 day for every 5 years of work experience. */
export const SERVICE_BONUS_EVERY_YEARS = 5;
/** Art. 32(2): size of each service bonus. */
export const SERVICE_BONUS_DAYS = 1;

/**
 * Art. 32(4): +2 days for mothers with a child under 3, single parents and
 * persons with disabilities. Not cumulative: at most +2 in total.
 */
export const SPECIAL_CATEGORY_BONUS_DAYS = 2;
/** Art. 32(4): age limit of the child for the mothers' bonus. */
export const SPECIAL_CATEGORY_CHILD_AGE_YEARS = 3;

/** Art. 32(3): jobs with harmful conditions: at least 30 working days. */
export const HARMFUL_CONDITIONS_MIN_DAYS = 30;

/** Art. 35: the right to USE annual leave starts after 6 months of continuous work. */
export const RIGHT_TO_USE_AFTER_MONTHS = 6;

/** Art. 36: 1.5 working days per full month worked (pro rata). */
export const PRORATA_DAYS_PER_MONTH = 1.5;

/** Art. 37(5): one part of the leave must be at least 10 consecutive working days. */
export const MIN_CONSECUTIVE_BLOCK_DAYS = 10;

/**
 * Art. 37(6): the rest must be used by 30 June of the next year, i.e. 6 months
 * after a calendar year ends. For leave years counted from the start date we
 * apply the same 6 months after the leave year ends (assumption, configurable).
 */
export const CARRYOVER_MONTHS_DEFAULT = 6;
/** Art. 37(6): the calendar deadline, as month/day. */
export const CALENDAR_DEADLINE = { month: 6, day: 30 } as const;

// ---------------------------------------------------------------------------
// Sick leave and work injury
// ---------------------------------------------------------------------------

/** Art. 59(1): up to 20 working days per year of sick leave, paid 100% by the employer. */
export const SICK_LEAVE_EMPLOYER_DAYS_PER_YEAR = 20;
/** Art. 59(1): pay rate during employer-paid sick leave. */
export const SICK_LEAVE_PAY_PERCENT = 100;
/** Art. 54(4): a medical certificate may be required for absences longer than 3 days. */
export const MEDICAL_CERTIFICATE_AFTER_DAYS = 3;

/** Art. 59(3): pay rate during leave for a work injury or occupational disease. */
export const WORK_INJURY_PAY_PERCENT = 70;
/** Art. 59(4): work-injury leave lasts from 10 … */
export const WORK_INJURY_MIN_DAYS = 10;
/** Art. 59(4): … up to 90 working days. */
export const WORK_INJURY_MAX_DAYS = 90;

// ---------------------------------------------------------------------------
// Other paid leave (Art. 39) – days per event
// ---------------------------------------------------------------------------

/** Art. 39(1.1): marriage – 5 paid days. */
export const MARRIAGE_DAYS = 5;
/** Art. 39(1.2), 3(1.16): death of a close family member – 5 paid days. */
export const BEREAVEMENT_DAYS = 5;
/** Art. 39(1.3): birth of a child – 3 paid days. */
export const CHILD_BIRTH_DAYS = 3;
/** Art. 39(1.5): blood donation – 1 paid day. */
export const BLOOD_DONATION_DAYS = 1;

// ---------------------------------------------------------------------------
// Maternity and paternity
// ---------------------------------------------------------------------------

/** Art. 49: maternity leave lasts up to 12 months in total. */
export const MATERNITY_TOTAL_MONTHS = 12;
/** Art. 49: first 6 months paid by the employer … */
export const MATERNITY_EMPLOYER_MONTHS = 6;
/** Art. 49: … at 70% of the base salary. */
export const MATERNITY_EMPLOYER_PAY_PERCENT = 70;
/** Art. 49: next 3 months paid by the Government … */
export const MATERNITY_GOVERNMENT_MONTHS = 3;
/** Art. 49: … at 50% of the average wage in Kosovo. */
export const MATERNITY_GOVERNMENT_PAY_PERCENT = 50;
/** Art. 49: last 3 months are optional and unpaid. */
export const MATERNITY_UNPAID_MONTHS = 3;
/** Art. 49: maternity leave may start up to 45 days before the expected birth. */
export const MATERNITY_START_BEFORE_BIRTH_DAYS = 45;

/** Art. 50(2): paternity – 2 paid days … */
export const PATERNITY_PAID_DAYS = 2;
/** Art. 50(2): … plus 2 weeks unpaid … */
export const PATERNITY_UNPAID_WEEKS = 2;
/** Art. 50(2): … which can be used until the child turns 3. */
export const PATERNITY_UNTIL_CHILD_AGE_YEARS = 3;

// ---------------------------------------------------------------------------
// App settings that are NOT law (kept here so all numbers live in one file)
// ---------------------------------------------------------------------------

/** Not law: warn about days that expire within this many calendar days. */
export const EXPIRY_WARNING_WINDOW_DAYS = 60;
