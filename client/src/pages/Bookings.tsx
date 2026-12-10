import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getBookings } from "../services/booking";
import { useAppSelector } from "../app/hook/hook";

/* ─────────────────── Types ─────────────────── */

interface Booking {
    booking_id: number;
    movie_title: string;
    theater_name: string;
    screen_name: string;
    start_time: string;
    end_time: string;
    ticket_number: string;
    qrcode: string;
    booked_at: string;
    total_amount: number;
    seats: string[];
}

type BookingStatus = "upcoming" | "live" | "past" | "unknown";
type Filter = "all" | "upcoming" | "live" | "past";

const focusStyles =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-4 focus-visible:ring-offset-[#0B1020]";

// Assumes your cinemas operate in India.
// For multiple regions, use each cinema's timezone from the API.
const CINEMA_TIMEZONE = "Asia/Kolkata";

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: CINEMA_TIMEZONE,
});

const timeFormatter = new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: CINEMA_TIMEZONE,
});

const currencyFormatter = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
});

function timestamp(value: string) {
    return new Date(value).getTime();
}

function formatDate(value: string) {
    const date = new Date(value);

    return Number.isFinite(date.getTime())
        ? dateFormatter.format(date)
        : "Date unavailable";
}

function formatTime(value: string) {
    const date = new Date(value);

    return Number.isFinite(date.getTime())
        ? timeFormatter.format(date)
        : "Time unavailable";
}

function formatAmount(value: number) {
    const amount = Number(value);

    return Number.isFinite(amount)
        ? currencyFormatter.format(amount)
        : "Amount unavailable";
}

function getStatus(booking: Booking, now: number): BookingStatus {
    const start = timestamp(booking.start_time);
    const end = timestamp(booking.end_time);

    if (!Number.isFinite(start)) return "unknown";
    if (start > now) return "upcoming";

    // Do not infer that a show has ended without a valid end time.
    if (!Number.isFinite(end) || end < start) return "unknown";

    return end > now ? "live" : "past";
}

/* ─────────────────── Icons ─────────────────── */

function TicketIcon({ className = "h-5 w-5" }: { className?: string }) {
    return (
        <svg
            aria-hidden="true"
            className={className}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.7}
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d="M4 5h16a1 1 0 0 1 1 1v3a3 3 0 0 0 0 6v3a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-3a3 3 0 0 0 0-6V6a1 1 0 0 1 1-1Z" />
            <path d="M15 5v2m0 3v2m0 3v2m0 1v1" />
        </svg>
    );
}

function ArrowIcon() {
    return (
        <svg
            aria-hidden="true"
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d="M5 12h14m-6-6 6 6-6 6" />
        </svg>
    );
}

/* ─────────────────── Status ─────────────────── */

const statusStyles: Record<
    BookingStatus,
    { label: string; classes: string }
> = {
    upcoming: {
        label: "Upcoming",
        classes:
            "border-emerald-400/25 bg-emerald-400/10 text-emerald-300",
    },
    live: {
        label: "In progress",
        classes: "border-amber-400/25 bg-amber-400/10 text-amber-200",
    },
    past: {
        label: "Past show",
        classes: "border-white/15 bg-white/5 text-slate-300",
    },
    unknown: {
        label: "Schedule unavailable",
        classes: "border-white/15 bg-white/5 text-slate-300",
    },
};

function StatusBadge({ status }: { status: BookingStatus }) {
    const config = statusStyles[status];

    return (
        <span
            className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${config.classes}`}
        >
            <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-current"
            />
            {config.label}
        </span>
    );
}

/* ─────────────────── Ticket dialog ─────────────────── */

function TicketDialog({
    booking,
    onClose,
}: {
    booking: Booking;
    onClose: () => void;
}) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const [qrFailed, setQrFailed] = useState(false);

    useEffect(() => {
        const dialog = dialogRef.current;
        const previousFocus = document.activeElement;
        const previousOverflow = document.body.style.overflow;

        if (dialog && !dialog.open) dialog.showModal();

        document.body.style.overflow = "hidden";

        return () => {
            if (dialog?.open) dialog.close();
            document.body.style.overflow = previousOverflow;

            if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
                previousFocus.focus();
            }
        };
    }, []);

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby="ticket-dialog-title"
            aria-describedby="ticket-dialog-description"
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
            onClick={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
            className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-3xl border border-white/15 bg-[#151D30] p-0 text-white shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-sm"
        >
            {/* Inner wrapper prevents clicks within the ticket closing it. */}
            <div>
                <div className="flex items-center justify-between gap-4 border-b border-white/10 px-6 py-5">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-300">
                            CineBook
                        </p>
                        <h2 id="ticket-dialog-title" className="mt-1 text-lg font-semibold">
                            Your digital ticket
                        </h2>
                    </div>

                    <button
                        autoFocus
                        type="button"
                        onClick={onClose}
                        aria-label="Close ticket"
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 text-slate-300 transition-colors hover:bg-white/10 hover:text-white ${focusStyles}`}
                    >
                        <svg
                            aria-hidden="true"
                            className="h-5 w-5"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={1.8}
                            strokeLinecap="round"
                        >
                            <path d="m6 6 12 12M18 6 6 18" />
                        </svg>
                    </button>
                </div>

                <div className="px-6 py-6">
                    <h3 className="text-center text-xl font-semibold leading-snug">
                        {booking.movie_title}
                    </h3>

                    <p
                        id="ticket-dialog-description"
                        className="mt-2 text-center text-sm leading-6 text-slate-300"
                    >
                        Your booking details and QR code are shown below.
                    </p>

                    <div className="mx-auto my-6 flex min-h-56 w-56 items-center justify-center rounded-2xl bg-white p-4">
                        {qrFailed || !booking.qrcode ? (
                            <p role="status" className="text-center text-sm text-slate-700">
                                QR code unavailable. Keep your ticket reference handy.
                            </p>
                        ) : (
                            <img
                                src={booking.qrcode}
                                alt={`Ticket QR code for ${booking.ticket_number}`}
                                width={192}
                                height={192}
                                className="h-48 w-48 object-contain"
                                onError={() => setQrFailed(true)}
                            />
                        )}
                    </div>

                    <div className="rounded-xl border border-white/10 bg-[#0B1020] px-4 py-3 text-center">
                        <p className="text-xs text-slate-400">Ticket reference</p>
                        <p className="mt-1 break-all font-mono text-sm font-medium tracking-wide">
                            {booking.ticket_number}
                        </p>
                    </div>

                    <dl className="mt-6 space-y-4 text-sm">
                        <div>
                            <dt className="text-xs text-slate-400">Cinema</dt>
                            <dd className="mt-1 font-medium">{booking.theater_name}</dd>
                            <dd className="mt-1 text-slate-300">{booking.screen_name}</dd>
                        </div>

                        <div>
                            <dt className="text-xs text-slate-400">Showtime · IST</dt>
                            <dd className="mt-1 font-medium">
                                {formatDate(booking.start_time)}
                            </dd>
                            <dd className="mt-1 text-slate-300">
                                {formatTime(booking.start_time)} – {formatTime(booking.end_time)}
                            </dd>
                        </div>

                        <div>
                            <dt className="text-xs text-slate-400">
                                Seats · {booking.seats.length}
                            </dt>
                            <dd className="mt-2 flex flex-wrap gap-2">
                                {booking.seats.length ? (
                                    booking.seats.map((seat, index) => (
                                        <span
                                            key={`${seat}-${index}`}
                                            className="rounded-md border border-violet-400/20 bg-violet-400/10 px-2.5 py-1 text-xs font-medium text-violet-200"
                                        >
                                            {seat}
                                        </span>
                                    ))
                                ) : (
                                    <span className="text-slate-300">Seats unavailable</span>
                                )}
                            </dd>
                        </div>
                    </dl>

                    <div className="mt-6 flex items-center justify-between border-t border-dashed border-white/20 pt-5">
                        <span className="text-sm text-slate-300">Booking total</span>
                        <span className="text-lg font-semibold">
                            {formatAmount(booking.total_amount)}
                        </span>
                    </div>

                    <p className="mt-5 text-center text-xs leading-5 text-slate-400">
                        Keep your ticket reference and QR code private.
                    </p>
                </div>
            </div>
        </dialog>
    );
}

/* ─────────────────── Booking card ─────────────────── */

function BookingCard({
    booking,
    now,
    onShowTicket,
}: {
    booking: Booking;
    now: number;
    onShowTicket: (booking: Booking) => void;
}) {
    const status = getStatus(booking, now);
    const isActive = status === "upcoming" || status === "live";

    return (
        <article
            className={`overflow-hidden rounded-2xl border bg-[#151D30] ${isActive ? "border-violet-400/30" : "border-white/10"
                }`}
        >
            <div
                aria-hidden="true"
                className={`h-1 ${isActive
                        ? "bg-gradient-to-r from-violet-500 to-violet-300"
                        : "bg-white/10"
                    }`}
            />

            <div className="p-5 sm:p-6">
                <div className="flex flex-col items-start justify-between gap-3 sm:flex-row">
                    <div className="min-w-0">
                        <p className="mb-2 text-xs font-medium text-violet-300">
                            Movie reservation
                        </p>
                        <h2 className="break-words text-xl font-semibold leading-snug tracking-tight">
                            {booking.movie_title}
                        </h2>
                    </div>

                    <StatusBadge status={status} />
                </div>

                <dl className="mt-6 grid gap-5 sm:grid-cols-2">
                    <div>
                        <dt className="text-xs text-slate-400">Cinema & screen</dt>
                        <dd className="mt-1.5 text-sm font-medium">
                            {booking.theater_name}
                        </dd>
                        <dd className="mt-1 text-sm text-slate-300">
                            {booking.screen_name}
                        </dd>
                    </div>

                    <div>
                        <dt className="text-xs text-slate-400">Showtime · IST</dt>
                        <dd className="mt-1.5 text-sm font-medium">
                            {formatDate(booking.start_time)}
                        </dd>
                        <dd className="mt-1 text-sm text-slate-300">
                            {formatTime(booking.start_time)} – {formatTime(booking.end_time)}
                        </dd>
                    </div>

                    <div className="sm:col-span-2">
                        <dt className="text-xs text-slate-400">
                            {booking.seats.length}{" "}
                            {booking.seats.length === 1 ? "seat" : "seats"}
                        </dt>
                        <dd className="mt-2 flex flex-wrap gap-2">
                            {booking.seats.length ? (
                                booking.seats.map((seat, index) => (
                                    <span
                                        key={`${seat}-${index}`}
                                        className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200"
                                    >
                                        {seat}
                                    </span>
                                ))
                            ) : (
                                <span className="text-sm text-slate-300">
                                    Seat details unavailable
                                </span>
                            )}
                        </dd>
                    </div>
                </dl>
            </div>

            <div className="mx-5 border-t border-dashed border-white/20 sm:mx-6" />

            <div className="flex flex-col justify-between gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
                <div className="min-w-0">
                    <p className="text-xs text-slate-400">Ticket reference</p>
                    <p className="mt-1 break-all font-mono text-xs text-slate-200">
                        {booking.ticket_number}
                    </p>
                    <p className="mt-2 text-xs text-slate-400">
                        Booked {formatDate(booking.booked_at)}
                    </p>
                </div>

                <div className="flex items-center justify-between gap-5 sm:justify-end">
                    <div className="shrink-0">
                        <p className="text-xs text-slate-400">Total</p>
                        <p className="mt-1 text-lg font-semibold">
                            {formatAmount(booking.total_amount)}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => onShowTicket(booking)}
                        aria-label={`View ticket for ${booking.movie_title}, ${formatDate(
                            booking.start_time,
                        )}`}
                        className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-colors ${focusStyles} ${isActive
                                ? "bg-violet-700 text-white hover:bg-violet-600"
                                : "border border-white/15 bg-white/5 text-white hover:bg-white/10"
                            }`}
                    >
                        <TicketIcon className="h-4 w-4" />
                        View ticket
                    </button>
                </div>
            </div>
        </article>
    );
}

/* ─────────────────── Loading & empty states ─────────────────── */

function BookingSkeletons() {
    return (
        <div role="status" aria-label="Loading bookings" className="space-y-5">
            {[0, 1, 2].map((index) => (
                <div
                    key={index}
                    aria-hidden="true"
                    className="rounded-2xl border border-white/10 bg-[#151D30] p-6 motion-safe:animate-pulse"
                >
                    <div className="h-6 w-2/3 rounded bg-white/10" />
                    <div className="mt-6 grid grid-cols-2 gap-5">
                        <div className="h-14 rounded bg-white/5" />
                        <div className="h-14 rounded bg-white/5" />
                    </div>
                    <div className="mt-6 h-10 w-1/2 rounded bg-white/5" />
                    <div className="mt-6 border-t border-white/10 pt-5">
                        <div className="ml-auto h-11 w-32 rounded-xl bg-white/10" />
                    </div>
                </div>
            ))}
        </div>
    );
}

function EmptyState({
    title,
    description,
    login = false,
}: {
    title: string;
    description: string;
    login?: boolean;
}) {
    return (
        <div className="rounded-2xl border border-dashed border-white/20 bg-[#151D30] px-6 py-16 text-center">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-violet-400/20 bg-violet-400/10 text-violet-300">
                <TicketIcon className="h-8 w-8" />
            </div>

            <h2 className="text-xl font-semibold">{title}</h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[#A8B3C7]">
                {description}
            </p>

            <Link
                to={login ? "/login" : "/movies"}
                className={`mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-violet-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-violet-600 ${focusStyles}`}
            >
                {login ? "Sign in" : "Explore movies"}
                <ArrowIcon />
            </Link>
        </div>
    );
}

/* ─────────────────── Main page ─────────────────── */

export default function Bookings() {
    const { user } = useAppSelector((state) => state.auth);

    const [filter, setFilter] = useState<Filter>("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [now, setNow] = useState(() => Date.now());

    // Bind the open ticket to its owner to avoid showing it after account changes.
    const [selectedTicket, setSelectedTicket] = useState<{
        ownerId: NonNullable<typeof user>["id"];
        bookingId: number;
    } | null>(null);

    const {
        data,
        isLoading,
        isError,
        isFetching,
        refetch,
    } = useQuery<Booking[]>({
        queryKey: ["bookings", user?.id],
        queryFn: () => {
            if (!user) throw new Error("Authentication required");
            return getBookings(user.id);
        },
        enabled: Boolean(user),
    });

    useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), 30_000);
        return () => window.clearInterval(timer);
    }, []);

    useEffect(() => {
        setSelectedTicket(null);
        setSearchQuery("");
        setFilter("all");
    }, [user?.id]);

    const bookings = data ?? [];

    const counts = {
        all: bookings.length,
        upcoming: bookings.filter((booking) => getStatus(booking, now) === "upcoming")
            .length,
        live: bookings.filter((booking) => getStatus(booking, now) === "live").length,
        past: bookings.filter((booking) => getStatus(booking, now) === "past").length,
    };

    const query = searchQuery.trim().toLowerCase();

    const filteredBookings = bookings
        .filter((booking) => {
            const matchesFilter =
                filter === "all" || getStatus(booking, now) === filter;

            const searchableText =
                `${booking.movie_title} ${booking.theater_name} ${booking.screen_name} ${booking.ticket_number}`.toLowerCase();

            return matchesFilter && searchableText.includes(query);
        })
        .sort((a, b) => {
            const aTime = timestamp(a.start_time);
            const bTime = timestamp(b.start_time);
            const aValid = Number.isFinite(aTime);
            const bValid = Number.isFinite(bTime);

            if (!aValid && !bValid) return 0;
            if (!aValid) return 1;
            if (!bValid) return -1;

            // In the full list, keep active reservations before past shows.
            if (filter === "all") {
                const aActive = ["upcoming", "live"].includes(getStatus(a, now));
                const bActive = ["upcoming", "live"].includes(getStatus(b, now));

                if (aActive !== bActive) return aActive ? -1 : 1;
                return aActive ? aTime - bTime : bTime - aTime;
            }

            return filter === "upcoming" ? aTime - bTime : bTime - aTime;
        });

    const qrBooking =
        user && selectedTicket?.ownerId === user.id
            ? bookings.find(
                (booking) => booking.booking_id === selectedTicket.bookingId,
            )
            : undefined;

    const filters: { key: Filter; label: string }[] = [
        { key: "all", label: "All bookings" },
        { key: "upcoming", label: "Upcoming" },
        { key: "live", label: "In progress" },
        { key: "past", label: "Past" },
    ];

    return (
        <main className="min-h-screen bg-[#0B1020] px-5 pb-16 pt-24 text-[#F8FAFC] selection:bg-violet-500 selection:text-white sm:px-8">
            <div className="mx-auto max-w-5xl">
                {/* Header */}
                <header className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                    <div>
                        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-violet-300">
                            Your cinema companion
                        </p>
                        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                            My bookings
                        </h1>
                        <p className="mt-3 text-sm leading-6 text-[#A8B3C7]">
                            Your movie plans, ticket details, and QR passes in one place.
                        </p>
                    </div>

                    <Link
                        to="/movies"
                        className={`inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-semibold transition-colors hover:bg-white/10 ${focusStyles}`}
                    >
                        Explore movies
                        <ArrowIcon />
                    </Link>
                </header>

                {!user ? (
                    <EmptyState
                        login
                        title="Your tickets are waiting"
                        description="Sign in to view your reservations and access your digital tickets."
                    />
                ) : isLoading ? (
                    <BookingSkeletons />
                ) : isError && data === undefined ? (
                    <div role="alert" className="rounded-2xl border border-rose-400/20 bg-[#151D30] px-6 py-14 text-center">
                        <h2 className="text-xl font-semibold">
                            We couldn’t load your bookings
                        </h2>
                        <p className="mt-3 text-sm text-[#A8B3C7]">
                            Please try again. Your reservations have not been changed.
                        </p>
                        <button
                            type="button"
                            disabled={isFetching}
                            onClick={() => void refetch()}
                            className={`mt-6 min-h-12 rounded-xl bg-violet-700 px-6 py-3 text-sm font-semibold hover:bg-violet-600 disabled:cursor-wait disabled:opacity-60 ${focusStyles}`}
                        >
                            {isFetching ? "Retrying…" : "Try again"}
                        </button>
                    </div>
                ) : bookings.length === 0 ? (
                    <EmptyState
                        title="Your next movie night starts here"
                        description="You haven’t made any reservations yet. Explore the lineup and find your next big-screen escape."
                    />
                ) : (
                    <>
                        {isError && (
                            <div role="alert" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/25 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">
                                <p>Couldn’t refresh. Showing previously loaded bookings.</p>
                                <button
                                    type="button"
                                    disabled={isFetching}
                                    onClick={() => void refetch()}
                                    className={`min-h-11 rounded-lg px-3 font-semibold underline underline-offset-4 disabled:opacity-60 ${focusStyles}`}
                                >
                                    {isFetching ? "Retrying…" : "Retry"}
                                </button>
                            </div>
                        )}

                        {/* Real, API-derived overview */}
                        <dl className="mb-8 grid grid-cols-3 gap-3 sm:gap-5">
                            {[
                                { label: "Reservations", value: counts.all },
                                { label: "Upcoming", value: counts.upcoming },
                                { label: "In progress", value: counts.live },
                            ].map((stat) => (
                                <div
                                    key={stat.label}
                                    className="rounded-2xl border border-white/10 bg-[#151D30] p-4 sm:p-5"
                                >
                                    <dt className="text-xs leading-5 text-slate-300">
                                        {stat.label}
                                    </dt>
                                    <dd className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                                        {stat.value}
                                    </dd>
                                </div>
                            ))}
                        </dl>

                        {/* Search and filters */}
                        <div className="mb-6 rounded-2xl border border-white/10 bg-[#151D30] p-4 sm:p-5">
                            <label
                                htmlFor="booking-search"
                                className="mb-2 block text-sm font-medium text-slate-200"
                            >
                                Find a reservation
                            </label>

                            <input
                                id="booking-search"
                                type="search"
                                value={searchQuery}
                                onChange={(event) => setSearchQuery(event.target.value)}
                                aria-controls="booking-results"
                                placeholder="Search movie, cinema, or ticket reference"
                                className="min-h-12 w-full rounded-xl border border-white/15 bg-[#0B1020] px-4 py-3 text-base text-white placeholder:text-slate-400 focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-400/30"
                            />

                            <div
                                role="group"
                                aria-label="Filter bookings by show schedule"
                                className="mt-4 flex flex-wrap gap-2"
                            >
                                {filters.map((item) => (
                                    <button
                                        key={item.key}
                                        type="button"
                                        aria-pressed={filter === item.key}
                                        aria-controls="booking-results"
                                        onClick={() => setFilter(item.key)}
                                        className={`inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${focusStyles} ${filter === item.key
                                                ? "border-violet-500 bg-violet-700 text-white"
                                                : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                                            }`}
                                    >
                                        {item.label}
                                        <span className="rounded-md bg-white/10 px-1.5 py-0.5">
                                            {counts[item.key]}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <p
                            role="status"
                            aria-live="polite"
                            aria-atomic="true"
                            className="mb-5 text-sm text-slate-300"
                        >
                            {filteredBookings.length}{" "}
                            {filteredBookings.length === 1 ? "reservation" : "reservations"}
                            {query ? " matching your search" : ""}
                        </p>

                        <div id="booking-results">
                            {filteredBookings.length ? (
                                <div className="grid items-start gap-5 lg:grid-cols-2">
                                    {filteredBookings.map((booking) => (
                                        <BookingCard
                                            key={booking.booking_id}
                                            booking={booking}
                                            now={now}
                                            onShowTicket={(selected) =>
                                                setSelectedTicket({
                                                    ownerId: user.id,
                                                    bookingId: selected.booking_id,
                                                })
                                            }
                                        />
                                    ))}
                                </div>
                            ) : (
                                <div className="rounded-2xl border border-dashed border-white/20 bg-[#151D30] px-6 py-14 text-center">
                                    <h2 className="text-lg font-semibold">
                                        No matching reservations
                                    </h2>
                                    <p className="mt-3 text-sm text-[#A8B3C7]">
                                        Try another search or view all your bookings.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSearchQuery("");
                                            setFilter("all");
                                        }}
                                        className={`mt-5 min-h-11 rounded-xl bg-violet-700 px-5 py-3 text-sm font-semibold hover:bg-violet-600 ${focusStyles}`}
                                    >
                                        Clear filters
                                    </button>
                                </div>
                            )}
                        </div>

                        <p className="mt-6 text-xs leading-5 text-slate-400">
                            Schedule labels reflect show times, not payment or cancellation
                            status. All show times are displayed in IST.
                        </p>
                    </>
                )}
            </div>

            {qrBooking && (
                <TicketDialog
                    key={qrBooking.booking_id}
                    booking={qrBooking}
                    onClose={() => setSelectedTicket(null)}
                />
            )}
        </main>
    );
}
