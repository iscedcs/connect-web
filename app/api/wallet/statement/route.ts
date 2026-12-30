/**
 * GET /api/wallet/statement
 * The signed-in user's wallet transactions as a CSV file.
 */
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getTransactions, getWalletStatus, type WalletTransaction } from '@/lib/services/wallet';

const PER_PAGE = 100;
/** Enough for 5,000 payments; past that the file says it is cut short. */
const MAX_PAGES = 50;

/** Quote a cell, and stop spreadsheets reading typed text as a formula. */
function cell(value: string): string {
	const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
	return `"${safe.replace(/"/g, '""')}"`;
}

function fail(status: number, message: string) {
	return NextResponse.json({ success: false, message }, { status });
}

export async function GET() {
	const accessToken = (await cookies()).get('accessToken')?.value;
	if (!accessToken) return fail(401, 'Not authenticated');

	// The wallet comes from the signed-in session, never from the request.
	const walletId = (await getWalletStatus(accessToken))?.walletId;
	if (!walletId) return fail(404, 'No wallet');

	const all: WalletTransaction[] = [];
	let pages = 1;
	for (let page = 1; page <= Math.min(pages, MAX_PAGES); page++) {
		const data = await getTransactions(accessToken, walletId, { page, perPage: PER_PAGE });
		// A statement with rows missing is worse than none.
		if (!data) return fail(502, 'Could not load your transactions. Please try again.');
		all.push(...data.transactions);
		pages = data.pagination.pages;
	}

	const lines = [
		'Date,Description,Money in,Money out,Fee,Balance after,Status,Reference',
		...all.map((tx) => {
			const credit = tx.flow === 'CREDIT';
			return [
				cell(new Date(tx.createdAt).toLocaleString('en-GB', { timeZone: 'Africa/Lagos' })),
				cell(tx.description || tx.type.replace(/_/g, ' ')),
				cell(credit ? tx.amount : ''),
				cell(credit ? '' : tx.amount),
				cell(tx.fee),
				cell(tx.balanceAfter),
				cell(tx.status),
				cell(tx.reference),
			].join(',');
		}),
	];
	if (pages > MAX_PAGES) lines.push(cell('Older payments are not included in this file.'));

	return new NextResponse(`\uFEFF${lines.join('\r\n')}\r\n`, {
		headers: {
			'Content-Type': 'text/csv; charset=utf-8',
			'Content-Disposition': 'attachment; filename="lyncon-wallet-statement.csv"',
			'Cache-Control': 'no-store',
		},
	});
}
