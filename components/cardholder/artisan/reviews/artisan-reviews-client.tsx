'use client';

import type { Review, ArtisanProfile } from '@/lib/types/artisan';
import { ArrowLeft, Star } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';

interface ArtisanReviewsClientProps {
	reviewsData: {
		reviews: Review[];
		total: number;
		page: number;
		totalPages: number;
	};
	artisan: ArtisanProfile;
}

function Stars({ rating }: { rating: number }) {
	return (
		<div className='flex gap-0.5'>
			{[1, 2, 3, 4, 5].map((i) => (
				<Star
					key={i}
					className={`size-3.5 ${
						i <= rating ?
							'fill-yellow-400 text-yellow-400'
						:	'text-white/20'
					}`}
				/>
			))}
		</div>
	);
}

export default function ArtisanReviewsClient({
	reviewsData,
	artisan,
}: ArtisanReviewsClientProps) {
	const reviews = reviewsData?.reviews ?? [];
	const total = reviewsData?.total ?? reviews.length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link
          href="/connect/artisan"
          className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
        >
          <ArrowLeft className="size-4 text-white" />
        </Link>
        <div>
          <h1 className="text-[28px] font-bold leading-[1.05] tracking-[-0.035em]">Reviews</h1>
          <p className="text-xs text-white/70">
            {total} review{total !== 1 ? "s" : ""} &middot;{" "}
            {artisan.averageRating > 0
              ? `${Number(artisan.averageRating).toFixed(1)} avg`
              : "No ratings yet"}
          </p>
        </div>
      </div>

      {/* Summary */}
      {artisan.averageRating > 0 && (
        <div className="bg-[linear-gradient(135deg,#0C2A3D,#131313_60%)] rounded-2xl p-5 border border-cp-primary/20 flex items-center gap-4">
          <div className="text-center">
            <p className="text-3xl font-bold text-white">
              {Number(artisan.averageRating).toFixed(1)}
            </p>
            <Stars rating={Math.round(artisan.averageRating)} />
          </div>
          <div className="text-xs text-white/80 space-y-1">
            <p>{artisan.totalReviews} total reviews</p>
            <p>
              {artisan.totalBookings} booking
              {artisan.totalBookings !== 1 ? "s" : ""}
            </p>
          </div>
        </div>
      )}

      {/* Review List */}
      {reviews.length === 0 ? (
        <div className="bg-white/5 rounded-xl p-8 text-center">
          <Star className="size-8 mx-auto mb-3 text-white/40" />
          <p className="text-sm font-medium mb-1 text-white">No reviews yet</p>
          <p className="text-xs text-white/60">
            Reviews will appear here after customers rate your services.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((review) => (
            <div
              key={review.id}
              className="bg-white/5 rounded-xl p-4 space-y-3"
            >
              <div className="flex items-center gap-3">
                {review.reviewer?.profilePhoto ? (
                  <Image
                    src={review.reviewer.profilePhoto}
                    alt=""
                    width={32}
                    height={32}
                    className="size-8 rounded-full object-cover"
                  />
                ) : (
                  <div className="size-8 rounded-full bg-white/10 flex items-center justify-center text-xs font-medium">
                    {review.reviewer?.name?.[0] ??
                      review.reviewerName?.[0] ??
                      "?"}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate text-white">
                    {review.reviewer?.name ??
                      review.reviewerName ??
                      "Anonymous"}
                  </p>
                  <p className="text-[10px] text-white/60">
                    {new Date(review.createdAt).toLocaleDateString("en-GB", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </p>
                </div>
                <Stars rating={review.rating} />
              </div>

              {review.comment && (
                <p className="text-sm text-white/90 leading-relaxed">
                  {review.comment}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
