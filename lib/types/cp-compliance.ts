/**
 * Compliance / post-signup KYC types (ENG-410, ENG-416).
 *
 * Reconciled with connect-nest `CpComplianceStatus` & `SubmitCpComplianceDto`.
 */

/** Canonical fields supported by connect-nest SubmitCpComplianceDto / isce-auth. */
export type ComplianceRequirementKey =
	| 'identificationType'
	| 'idNumber'
	| 'address'
	| 'dob'
	| 'businessAddress'
	| 'position';

export interface ComplianceRequirement {
	key: ComplianceRequirementKey | string;
	/** Human label; falls back to a derived one when the API omits it. */
	label: string;
	/** Optional helper text shown under the field on the form. */
	description?: string;
	required?: boolean;
	isCompleted?: boolean;
}

export interface ComplianceFeatureGating {
	coreAppAllowed: boolean;
	payoutsAllowed: boolean;
	verifiedBadge: boolean;
	eventPublishingAllowed: boolean;
}

export interface ComplianceStatus {
	userId?: string;
	userType?: string;
	/** True when nothing is outstanding. */
	complete: boolean;
	isCompliant: boolean;
	status: 'COMPLIANT' | 'INCOMPLETE';
	missing: ComplianceRequirement[];
	missingItems: string[];
	requirements: ComplianceRequirement[];
	featureGating: ComplianceFeatureGating;
}

const LABELS: Record<string, string> = {
	identificationType: 'Identification type',
	idNumber: 'Identification number',
	address: 'Personal address',
	dob: 'Date of birth',
	businessAddress: 'Business address',
	position: 'Position / Role',
};

const DESCRIPTIONS: Record<string, string> = {
	identificationType: 'NIN, BVN, CAC or TIN',
	idNumber: 'The number on the ID you selected',
	address: 'Your registered personal address',
	dob: 'Used to verify your identity',
	businessAddress: 'Official registered address of your business',
	position: 'Your role or job title in the business (e.g. Founder, Director)',
};

function humanize(key: string): string {
	if (LABELS[key]) return LABELS[key];
	return key
		.replace(/([A-Z])/g, ' $1')
		.replace(/[_-]/g, ' ')
		.replace(/^./, (c) => c.toUpperCase())
		.trim();
}

function mapRequirementList(rawList: unknown): ComplianceRequirement[] {
	if (!Array.isArray(rawList)) return [];
	return rawList
		.map((item) => {
			if (typeof item === 'string') {
				return {
					key: item,
					label: humanize(item),
					description: DESCRIPTIONS[item],
					required: true,
				};
			}
			if (item && typeof item === 'object') {
				const obj = item as Record<string, unknown>;
				const key = String(obj.key ?? obj.field ?? obj.name ?? '');
				if (!key) return null;
				return {
					key,
					label: String(obj.label ?? humanize(key)),
					description:
						typeof obj.description === 'string'
							? obj.description
							: DESCRIPTIONS[key],
					required: obj.required !== false,
					isCompleted:
						typeof obj.isCompleted === 'boolean'
							? obj.isCompleted
							: undefined,
				};
			}
			return null;
		})
		.filter(Boolean) as ComplianceRequirement[];
}

/**
 * Normalizes connect-nest's canonical `CpComplianceStatus` and legacy/wrapped
 * compliance payloads into one canonical `ComplianceStatus`.
 */
export function normalizeRequirements(payload: unknown): ComplianceStatus {
	const root = (payload ?? {}) as Record<string, unknown>;
	const body =
		root.data && typeof root.data === 'object'
			? (root.data as Record<string, unknown>)
			: root;

	const requirements = mapRequirementList(body.requirements);

	const rawMissing =
		body.missing ??
		body.incomplete ??
		body.incompleteRequirements ??
		(requirements.length > 0
			? requirements.filter((r) => r.isCompleted === false)
			: body.missingItems) ??
		[];

	const missing = mapRequirementList(rawMissing);
	const missingItems = Array.isArray(body.missingItems)
		? body.missingItems.map((k) => String(k))
		: missing.map((m) => m.key);

	const explicitComplete =
		typeof body.isCompliant === 'boolean'
			? body.isCompliant
			: typeof body.complete === 'boolean'
				? body.complete
				: typeof body.isComplete === 'boolean'
					? (body.isComplete as boolean)
					: body.status === 'COMPLIANT'
						? true
						: body.status === 'INCOMPLETE'
							? false
							: undefined;

	const isCompliant = explicitComplete ?? missing.length === 0;
	const complete =
		typeof body.complete === 'boolean' ? body.complete : isCompliant;

	const rawGating = (body.featureGating ?? {}) as Record<string, unknown>;
	const featureGating: ComplianceFeatureGating = {
		coreAppAllowed:
			typeof rawGating.coreAppAllowed === 'boolean'
				? rawGating.coreAppAllowed
				: true,
		payoutsAllowed: Boolean(rawGating.payoutsAllowed ?? isCompliant),
		verifiedBadge: Boolean(rawGating.verifiedBadge ?? isCompliant),
		eventPublishingAllowed: Boolean(
			rawGating.eventPublishingAllowed ?? isCompliant,
		),
	};

	return {
		...(typeof body.userId === 'string' ? { userId: body.userId } : {}),
		...(typeof body.userType === 'string'
			? { userType: body.userType }
			: {}),
		complete,
		isCompliant,
		status:
			body.status === 'COMPLIANT' || isCompliant
				? 'COMPLIANT'
				: 'INCOMPLETE',
		missing,
		missingItems,
		requirements,
		featureGating,
	};
}

/** Identification types accepted by the auth service's business signup DTO. */
export const IDENTIFICATION_TYPES = ['NIN', 'BVN', 'CAC', 'TIN'] as const;
export type IdentificationType = (typeof IDENTIFICATION_TYPES)[number];
