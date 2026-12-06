"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Star, Send, Edit3, MessageSquare } from "lucide-react";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import Link from "next/link";

interface Review {
  id: string;
  rating: number;
  title: string | null;
  body: string;
  createdAt: string;
  user: {
    name: string | null;
    email: string;
    image: string | null;
  };
}

interface ProductReviewsProps {
  productId: string;
  productName: string;
}

export function ProductReviews({
  productId,
  productName,
}: ProductReviewsProps) {
  const { status } = useSession();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formRating, setFormRating] = useState(5);
  const [formTitle, setFormTitle] = useState("");
  const [formBody, setFormBody] = useState("");
  const [hoverRating, setHoverRating] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchReviews = useCallback(async () => {
    try {
      const res = await fetch(`/api/reviews?productId=${productId}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setReviews(data.reviews || []);
        setAverageRating(data.averageRating || 0);
        setTotalReviews(data.totalReviews || 0);
      }
    } catch {
      // Keep existing state
    } finally {
      setIsLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formBody.trim()) {
      toast.error("กรุณาเขียนข้อความรีวิวก่อนส่ง");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          rating: formRating,
          title: formTitle.trim() || null,
          body: formBody.trim(),
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(data.message);
        setShowForm(false);
        setFormTitle("");
        setFormBody("");
        setFormRating(5);
        fetchReviews();
      } else {
        toast.error(data.error || "เกิดข้อผิดพลาด");
      }
    } catch {
      toast.error("ไม่สามารถส่งรีวิวได้ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("th-TH", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const ratingBars = [5, 4, 3, 2, 1].map((star) => {
    const count = reviews.filter((r) => r.rating === star).length;
    const percent = totalReviews > 0 ? (count / totalReviews) * 100 : 0;
    return { star, count, percent };
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        {/* Average Rating */}
        <div className="md:col-span-4 p-6 rounded-xl bg-[#131318] border border-zinc-800 flex flex-col items-center justify-center text-center">
          <div className="text-4xl font-bold text-white font-mono">
            {totalReviews > 0 ? averageRating.toFixed(1) : "—"}
          </div>
          <div className="flex items-center gap-0.5 my-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`w-4 h-4 ${
                  star <= Math.round(averageRating)
                    ? "fill-orange-400 text-orange-400"
                    : "text-zinc-700"
                }`}
              />
            ))}
          </div>
          <p className="text-xs text-zinc-400">
            {totalReviews > 0
              ? `จาก ${totalReviews} รีวิวผู้ใช้จริง`
              : "ยังไม่มีคะแนนรีวิว"}
          </p>
        </div>

        {/* Distribution */}
        <div className="md:col-span-5 p-6 rounded-xl bg-[#131318] border border-zinc-800 space-y-2">
          {ratingBars.map(({ star, count, percent }) => (
            <div key={star} className="flex items-center gap-3 text-xs">
              <span className="text-zinc-400 font-mono w-10 flex items-center gap-1">
                {star} <Star className="w-3 h-3 fill-orange-400 text-orange-400" />
              </span>
              <div className="flex-1 h-2 bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-orange-500 rounded-full transition-all duration-300"
                  style={{ width: `${percent}%` }}
                />
              </div>
              <span className="text-zinc-500 font-mono w-10 text-right">
                {count}
              </span>
            </div>
          ))}
        </div>

        {/* CTA */}
        <div className="md:col-span-3 p-6 rounded-xl bg-[#131318] border border-zinc-800 flex flex-col items-center justify-center text-center gap-3">
          <Edit3 className="w-7 h-7 text-orange-400" />
          <p className="text-xs text-zinc-300 font-semibold">
            ใช้งานรุ่นนี้อยู่หรือไม่?
          </p>
          {status === "authenticated" ? (
            <Button
              variant="default"
              size="sm"
              className="text-xs font-bold w-full"
              onClick={() => setShowForm(!showForm)}
            >
              {showForm ? "ปิดแบบฟอร์ม" : "เขียนรีวิว"}
            </Button>
          ) : (
            <Link href="/login" className="w-full">
              <Button variant="outline" size="sm" className="text-xs font-bold w-full">
                เข้าสู่ระบบเพื่อรีวิว
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Review Form */}
      {showForm && status === "authenticated" && (
        <form
          onSubmit={handleSubmitReview}
          className="p-6 rounded-xl bg-[#131318] border border-orange-500/40 space-y-4"
        >
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <Edit3 className="w-4 h-4 text-orange-400" />
            <span>เขียนรีวิว {productName}</span>
          </h4>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-400">
              คะแนนสินค้า *
            </label>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  className="p-1 cursor-pointer"
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  onClick={() => setFormRating(star)}
                >
                  <Star
                    className={`w-6 h-6 transition-colors ${
                      star <= (hoverRating || formRating)
                        ? "fill-orange-400 text-orange-400"
                        : "text-zinc-700"
                    }`}
                  />
                </button>
              ))}
              <span className="ml-2 text-xs font-mono text-zinc-300">
                {formRating}/5
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-400">
              หัวข้อรีวิว (ไม่บังคับ)
            </label>
            <input
              type="text"
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              placeholder="สรุปความประทับใจสั้น ๆ"
              className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-lg px-3.5 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-orange-500 outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-400">
              รายละเอียดการใช้งาน *
            </label>
            <textarea
              value={formBody}
              onChange={(e) => setFormBody(e.target.value)}
              placeholder="แชร์ประสบการณ์ใช้งานจริง เช่น เฟรมเรต แบตเตอรี่ น้ำหนัก หรือหน้าจอ..."
              rows={3}
              className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-lg px-3.5 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-orange-500 outline-none resize-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="submit"
              variant="default"
              size="sm"
              disabled={isSubmitting || !formBody.trim()}
              className="gap-2"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isSubmitting ? "กำลังบันทึก..." : "บันทึกรีวิว"}</span>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowForm(false)}
            >
              ยกเลิก
            </Button>
          </div>
        </form>
      )}

      {/* Review List */}
      {isLoading ? (
        <div className="p-8 rounded-xl bg-[#131318] border border-zinc-800 text-center text-xs text-zinc-500">
          กำลังโหลดรีวิว...
        </div>
      ) : reviews.length > 0 ? (
        <div className="space-y-3">
          {reviews.map((review) => (
            <div
              key={review.id}
              className="p-5 rounded-xl bg-[#131318] border border-zinc-800 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  {review.user.image ? (
                    <img
                      src={review.user.image}
                      alt={review.user.name || "User"}
                      className="w-8 h-8 rounded-lg object-cover border border-zinc-700"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-lg bg-orange-500/15 border border-orange-500/30 flex items-center justify-center text-orange-400 font-bold text-xs">
                      {review.user.name ? review.user.name[0].toUpperCase() : "U"}
                    </div>
                  )}
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-zinc-100">
                        {review.user.name || "สมาชิก CYBERDECK"}
                      </span>
                      <Badge variant="outline" className="text-[10px] py-0 px-1.5">
                        Member
                      </Badge>
                    </div>
                    <span className="text-[11px] text-zinc-500 font-mono">
                      {formatDate(review.createdAt)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-3.5 h-3.5 ${
                        star <= review.rating
                          ? "fill-orange-400 text-orange-400"
                          : "text-zinc-700"
                      }`}
                    />
                  ))}
                </div>
              </div>

              {review.title && (
                <h5 className="text-sm font-bold text-white">{review.title}</h5>
              )}
              <p className="text-xs text-zinc-300 leading-relaxed">{review.body}</p>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-8 rounded-xl bg-[#131318] border border-zinc-800 text-center space-y-2">
          <MessageSquare className="w-7 h-7 text-zinc-600 mx-auto" />
          <p className="text-sm font-semibold text-zinc-300">
            ยังไม่มีรีวิวสำหรับสินค้านี้
          </p>
          <p className="text-xs text-zinc-500">
            หากคุณเคยใช้งานรุ่นนี้ สามารถเข้าสู่ระบบเพื่อเขียนรีวิวคนแรกได้เลยครับ
          </p>
        </div>
      )}
    </div>
  );
}
