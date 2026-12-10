import { useState, useMemo, Fragment } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getShowById } from "../services/shows";
import { getSeatsByShowId, type Seat } from "../services/seats";
import { getBookedSeats } from "../services/booked_seats";
import { bookSeats } from "../services/booking";
import { useAppSelector } from "../app/hook/hook";
import Loader from "../components/Loader";
import toast from "react-hot-toast";
import "../styles/SeatSelection.css";
import "../styles/BookingConfirmation.css";

/* ──────────────────────────────────────────────
   Direction (unslop)
   Product:   seat picking and booking for a cinema show
   Character: calm, exact, dark-room
   World:     an auditorium before the lights go down
   Moment:    the seat map, the one place that carries detail
   Signature: ticket-stub dashed divider above the total
   ────────────────────────────────────────────── */

interface ShowDetails {
    show_id: number;
    start_time: string;
    end_time: string;
    movie_id: number;
    movie_title: string;
    movie_poster: string;
    movie_genre: string;
    movie_duration: string;
    movie_rating: string;
    theater_id: number;
    theater_name: string;
    theater_address: string;
    theater_city: string;
    screen_number: string;
    seat_rows: number;
    seat_cols: number;
}

interface SelectedSeatInfo {
    key: string;
    seatId: number;
    label: string;
    tier: string;
    price: number;
    row: number;
    col: number;
    tierColor: string;
}

interface BookingTicket {
    ticket_number: string;
    qrcode: string;
    booking_id: number;
}

const MAX_SEATS = 10;

/* Neutral graphite ramp, one amber accent */
const T = {
    bg: "bg-[#111113]",
    surface: "bg-[#18181b]",
    raised: "bg-[#1f1f23]",
    line: "border-white/[0.08]",
    text: "text-[#ededee]",
    text2: "text-[#a1a1a6]",
    muted: "text-[#6e6e73]",
};

const toastStyle = {
    background: "#1f1f23",
    color: "#ededee",
    border: "1px solid rgba(255,255,255,0.08)",
};

/* ── Helpers ── */

function formatTime(iso: string): string {
    return new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
}

function formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}

/* Tier colour lives only in a small status dot */
function getTierStyle(seatType: string): { label: string; dot: string } {
    switch (seatType) {
        case "premium": return { label: "Premium", dot: "bg-amber-400" };
        case "economy": return { label: "Economy", dot: "bg-emerald-400" };
        default: return { label: "Standard", dot: "bg-sky-400" };
    }
}

function getScreenType(screenNumber: string): string {
    const lower = screenNumber.toLowerCase();
    if (lower.includes("imax")) return "IMAX";
    if (lower.includes("gold") || lower.includes("luxe")) return "Gold";
    if (lower.includes("4dx")) return "4DX";
    return "2D";
}

/* ── Icon paths (one set, one stroke) ── */
const ICON = {
    theater: "M3.375 19.5h17.25m-17.25 0a1.125 1.125 0 0 1-1.125-1.125M3.375 19.5h1.5C5.496 19.5 6 18.996 6 18.375m-3.75 0V5.625m0 12.75v-1.5c0-.621.504-1.125 1.125-1.125m18.375 2.625V5.625m0 12.75c0 .621-.504 1.125-1.125 1.125m1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125m0 3.75h-1.5A1.125 1.125 0 0 1 18 18.375M20.625 4.5H3.375m17.25 0c.621 0 1.125.504 1.125 1.125M20.625 4.5h-1.5C18.504 4.5 18 5.004 18 5.625m3.75 0v1.5c0 .621-.504 1.125-1.125 1.125M3.375 4.5c-.621 0-1.125.504-1.125 1.125M3.375 4.5h1.5C5.496 4.5 6 5.004 6 5.625m-3.75 0v1.5c0 .621.504 1.125 1.125 1.125m0 0h1.5m-1.5 0c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125m1.5-3.75C5.496 8.25 6 7.746 6 7.125v-1.5M4.875 8.25C5.496 8.25 6 8.754 6 9.375v1.5c0 .621-.504 1.125-1.125 1.125m1.5 0h12m-12 0c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125m12-3.75c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125m0 3.75h-1.5m1.5 0c.621 0 1.125.504 1.125 1.125v1.5c0 .621-.504 1.125-1.125 1.125m-17.25 0h1.5m14.25 0h1.5",
    screen: "M6 20.25h12m-7.5-3v3m3-3v3m-10.125-3h17.25c.621 0 1.125-.504 1.125-1.125V4.875c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125Z",
    calendar: "M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5",
    clock: "M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
    bag: "M20.25 7.5l-.625 10.632a2.25 2.25 0 0 1-2.247 2.118H6.622a2.25 2.25 0 0 1-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z",
    ticket: "M16.5 6v.75m0 3v.75m0 3v.75m0 3V18m-9-5.25h5.25M7.5 15h3M3.375 5.25c-.621 0-1.125.504-1.125 1.125v3.026a2.999 2.999 0 0 1 0 5.198v3.026c0 .621.504 1.125 1.125 1.125h17.25c.621 0 1.125-.504 1.125-1.125v-3.026a2.999 2.999 0 0 1 0-5.198V6.375c0-.621-.504-1.125-1.125-1.125H3.375Z",
    arrow: "M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3",
    check: "M4.5 12.75l6 6 9-13.5",
};

function Svg({ d, className, stroke = 1.5 }: { d: string; className?: string; stroke?: number }) {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={stroke} stroke="currentColor" className={className}>
            <path strokeLinecap="round" strokeLinejoin="round" d={d} />
        </svg>
    );
}

/* ──────────────────────────────────────────────
   Seat Selection Page
   ────────────────────────────────────────────── */

export default function SeatSelection() {
    const { movie_id, show_id } = useParams<{ movie_id: string; show_id: string }>();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { user } = useAppSelector((state) => state.auth);
    const [selectedSeats, setSelectedSeats] = useState<Set<string>>(new Set());
    const [bookingTicket, setBookingTicket] = useState<BookingTicket | null>(null);
    const [confirmedSeats, setConfirmedSeats] = useState<SelectedSeatInfo[]>([]);
    const [confirmedTotal, setConfirmedTotal] = useState<number>(0);

    const { data: show, isLoading: showLoading, isError: showError } = useQuery<ShowDetails>({
        queryKey: ["show-details", show_id],
        queryFn: () => getShowById(Number(show_id)),
        enabled: !!show_id,
    });

    const { data: seats = [], isLoading: seatsLoading } = useQuery<Seat[]>({
        queryKey: ["seats", show_id],
        queryFn: () => getSeatsByShowId(Number(show_id)),
        enabled: !!show_id,
    });

    const { data: bookedSeatsData, isLoading: bookedSeatsLoading } = useQuery({
        queryKey: ["booked-seats", show_id],
        queryFn: () => getBookedSeats(Number(show_id)),
        enabled: !!show_id,
    });

    const bookedSeatIds = useMemo(() => {
        const ids = new Set<number>();
        for (const row of bookedSeatsData?.data ?? []) ids.add(row.seat_id);
        return ids;
    }, [bookedSeatsData]);

    const seatGrid = useMemo(() => {
        const grid = new Map<number, Map<number, Seat>>();
        for (const seat of seats) {
            if (!grid.has(seat.row_number)) grid.set(seat.row_number, new Map());
            grid.get(seat.row_number)!.set(seat.col_number, seat);
        }
        return grid;
    }, [seats]);

    const tierInfo = useMemo(() => {
        const tiers = new Map<string, { price: number; minRow: number; maxRow: number }>();
        for (const seat of seats) {
            const existing = tiers.get(seat.seat_type);
            if (!existing) {
                tiers.set(seat.seat_type, { price: Number(seat.price), minRow: seat.row_number, maxRow: seat.row_number });
            } else {
                existing.minRow = Math.min(existing.minRow, seat.row_number);
                existing.maxRow = Math.max(existing.maxRow, seat.row_number);
            }
        }
        return tiers;
    }, [seats]);

    const isLoading = showLoading || seatsLoading || bookedSeatsLoading;
    const isError = showError;

    const toggleSeat = (seatKey: string) => {
        const [r, c] = seatKey.split("-").map(Number);
        const seat = seatGrid.get(r)?.get(c);
        if (seat && bookedSeatIds.has(seat.id)) {
            toast.error(`Seat ${seat.seat_number} is already booked`, { style: toastStyle });
            return;
        }
        setSelectedSeats((prev) => {
            const next = new Set(prev);
            if (next.has(seatKey)) {
                next.delete(seatKey);
            } else {
                if (next.size >= MAX_SEATS) {
                    toast.error(`Maximum ${MAX_SEATS} seats per booking`, { style: toastStyle });
                    return prev;
                }
                next.add(seatKey);
            }
            return next;
        });
    };

    const bookingSummary = useMemo(() => {
        if (!show) return { seats: [] as SelectedSeatInfo[], total: 0, tierBreakdown: {} as Record<string, { count: number; price: number; dot: string }> };

        const selectedSeatInfos: SelectedSeatInfo[] = Array.from(selectedSeats)
            .map((key) => {
                const [r, c] = key.split("-").map(Number);
                const dbSeat = seatGrid.get(r)?.get(c);
                const style = getTierStyle(dbSeat?.seat_type || "standard");
                return {
                    key,
                    seatId: dbSeat?.id ?? 0,
                    label: dbSeat?.seat_number ?? `${String.fromCharCode(65 + r)}${c + 1}`,
                    tier: style.label,
                    price: dbSeat ? Number(dbSeat.price) : 250,
                    row: r,
                    col: c,
                    tierColor: style.dot,
                };
            })
            .sort((a, b) => a.row - b.row || a.col - b.col);

        const total = selectedSeatInfos.reduce((sum, s) => sum + s.price, 0);
        const tierBreakdown: Record<string, { count: number; price: number; dot: string }> = {};
        selectedSeatInfos.forEach((s) => {
            if (!tierBreakdown[s.tier]) tierBreakdown[s.tier] = { count: 0, price: s.price, dot: s.tierColor };
            tierBreakdown[s.tier].count++;
        });
        return { seats: selectedSeatInfos, total, tierBreakdown };
    }, [selectedSeats, show, seatGrid]);

    const aisleCol = show ? Math.floor(show.seat_cols / 2) : 0;

    const bookingMutation = useMutation({
        mutationKey: ["booking"],
        mutationFn: (params: { userId: number; showId: number; seats: typeof bookingSummary.seats }) =>
            bookSeats(params.userId, params.showId, params.seats),
        onSuccess: (data) => {
            setConfirmedSeats([...bookingSummary.seats]);
            setConfirmedTotal(bookingSummary.total);
            setBookingTicket({
                ticket_number: data?.data?.ticket_number ?? "",
                qrcode: data?.data?.qrcode ?? "",
                booking_id: data?.data?.booking_id ?? data?.data?.id ?? 0,
            });
            setSelectedSeats(new Set());
        },
        onError: () => {
            toast.error("Failed to book seats", { style: toastStyle });
        },
    });

    const handleCloseConfirmation = () => {
        setBookingTicket(null);
        setSelectedSeats(new Set());
        queryClient.invalidateQueries({ queryKey: ["booked-seats", show_id] });
        queryClient.invalidateQueries({ queryKey: ["seats", show_id] });
    };

    const handleBookNow = () => {
        if (!user) {
            toast.error("Log in to book seats", { style: toastStyle });
            navigate("/login");
            return;
        }
        if (selectedSeats.size === 0) {
            toast.error("Select at least one seat", { style: toastStyle });
            return;
        }
        bookingMutation.mutate({ userId: user.id, showId: Number(show_id), seats: bookingSummary.seats });
    };

    if (isLoading) return <Loader />;

    if (isError || !show) {
        return (
            <div className={`min-h-screen ${T.bg} flex flex-col items-center justify-center pt-16 px-5 text-center`}>
                <h2 className={`text-xl font-medium ${T.text} mb-2`}>Show not found</h2>
                <p className={`text-sm ${T.muted} mb-6`}>This show doesn't exist or has been removed</p>
                <Link
                    to={`/movies/${movie_id}/shows`}
                    className={`px-4 py-2 rounded-lg text-sm font-medium ${T.text} ${T.raised} border ${T.line} hover:bg-[#26262b] transition-colors`}
                >
                    Back to shows
                </Link>
            </div>
        );
    }

    const screenType = getScreenType(show.screen_number);
    const canBook = selectedSeats.size > 0 && !bookingMutation.isPending;
    const bookLabel = `Book ${selectedSeats.size} seat${selectedSeats.size > 1 ? "s" : ""} · ₹${bookingSummary.total}`;

    return (
        <div className={`min-h-screen ${T.bg} ${T.text}`}>

            {/* ── Header ── */}
            <section className={`border-b ${T.line}`}>
                <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-24 pb-6">
                    <nav className={`flex items-center gap-2 text-xs ${T.muted} mb-5`}>
                        <Link to="/movies" className="hover:text-[#ededee] transition-colors">Movies</Link>
                        <span>/</span>
                        <Link to={`/movies/${show.movie_id}`} className="hover:text-[#ededee] transition-colors truncate max-w-[120px]">{show.movie_title}</Link>
                        <span>/</span>
                        <Link to={`/movies/${show.movie_id}/shows`} className="hover:text-[#ededee] transition-colors">Shows</Link>
                        <span>/</span>
                        <span className={T.text2}>Seats</span>
                    </nav>

                    <div className="flex items-start gap-5">
                        <img
                            src={show.movie_poster}
                            alt={show.movie_title}
                            className={`w-20 h-28 object-cover rounded-xl border ${T.line} flex-shrink-0 hidden sm:block`}
                        />
                        <div className="flex-1 min-w-0">
                            <h1 className="text-2xl sm:text-3xl font-medium tracking-tight leading-tight truncate">{show.movie_title}</h1>
                            <p className={`mt-2 text-sm ${T.text2} tabular-nums`}>
                                {show.movie_genre} · {show.movie_duration} · {show.movie_rating}/10
                            </p>

                            <dl className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-3 max-w-2xl">
                                <div>
                                    <dt className={`text-xs ${T.muted}`}>Theater</dt>
                                    <dd className="text-sm mt-0.5 truncate">{show.theater_name}</dd>
                                </div>
                                <div>
                                    <dt className={`text-xs ${T.muted}`}>Screen</dt>
                                    <dd className="text-sm mt-0.5">{show.screen_number} · {screenType}</dd>
                                </div>
                                <div>
                                    <dt className={`text-xs ${T.muted}`}>Showtime</dt>
                                    <dd className="text-sm mt-0.5 tabular-nums">
                                        {formatDate(show.start_time)}, {formatTime(show.start_time)} – {formatTime(show.end_time)}
                                    </dd>
                                </div>
                            </dl>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── Seat map + summary ── */}
            <section className="max-w-6xl mx-auto px-4 sm:px-8 py-8">
                <div className="flex flex-col lg:flex-row gap-8">

                    <div className="flex-1 min-w-0">
                        {/* Tier legend */}
                        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 mb-6">
                            {Array.from(tierInfo.entries()).map(([type, info]) => {
                                const style = getTierStyle(type);
                                const a = String.fromCharCode(65 + info.minRow);
                                const b = String.fromCharCode(65 + info.maxRow);
                                return (
                                    <div key={type} className="flex items-center gap-2 text-xs">
                                        <span className={`w-2 h-2 rounded-full ${style.dot}`} />
                                        <span className={`${T.text} tabular-nums`}>₹{info.price}</span>
                                        <span className={T.text2}>{style.label}</span>
                                        <span className={T.muted}>{a === b ? `Row ${a}` : `Rows ${a}–${b}`}</span>
                                    </div>
                                );
                            })}
                        </div>

                        <div className={`relative rounded-2xl ${T.surface} border ${T.line} p-6 sm:p-8 overflow-x-auto`}>
                            <div className="screen-curve" />

                            <div className="seat-grid">
                                {Array.from(seatGrid.entries())
                                    .sort(([a], [b]) => a - b)
                                    .map(([rowIndex, cols]) => {
                                        const rowLetter = String.fromCharCode(65 + rowIndex);
                                        return (
                                            <div key={rowIndex} className="seat-row">
                                                <span className="seat-row-label" style={{ color: "#6e6e73" }}>{rowLetter}</span>

                                                {Array.from(cols.entries())
                                                    .sort(([a], [b]) => a - b)
                                                    .map(([colIndex, seat]) => {
                                                        const booked = bookedSeatIds.has(seat.id);
                                                        const selected = selectedSeats.has(`${rowIndex}-${colIndex}`);
                                                        return (
                                                            <Fragment key={colIndex}>
                                                                {colIndex === aisleCol && <div className="seat-gap" />}
                                                                <button
                                                                    className={`seat ${booked ? "seat-booked" : selected ? "seat-selected" : ""}`}
                                                                    onClick={() => toggleSeat(`${rowIndex}-${colIndex}`)}
                                                                    disabled={booked}
                                                                    title={`${seat.seat_number}${booked ? " (booked)" : ""}`}
                                                                >
                                                                    {colIndex + 1}
                                                                </button>
                                                            </Fragment>
                                                        );
                                                    })}

                                                <span className="seat-row-label" style={{ color: "#6e6e73" }}>{rowLetter}</span>
                                            </div>
                                        );
                                    })}
                            </div>

                            <div className="seat-legend">
                                <div className="legend-item"><div className="legend-dot available" /><span>Available</span></div>
                                <div className="legend-item"><div className="legend-dot selected" /><span>Selected</span></div>
                                <div className="legend-item"><div className="legend-dot taken" /><span>Booked</span></div>
                                <div className="legend-item"><div className="legend-dot locked" /><span>Locked</span></div>
                            </div>
                        </div>
                    </div>

                    {/* Summary (desktop) */}
                    <aside className="hidden lg:block w-[320px] flex-shrink-0">
                        <div className="sticky top-24">
                            <div className={`rounded-2xl ${T.surface} border ${T.line} p-5`}>
                                <h3 className="text-sm font-medium">Booking summary</h3>

                                <dl className="space-y-2 mt-4 text-xs">
                                    {[
                                        ["Movie", show.movie_title],
                                        ["Theater", show.theater_name],
                                        ["Screen", show.screen_number],
                                        ["Show", formatTime(show.start_time)],
                                    ].map(([k, v]) => (
                                        <div key={k} className="flex justify-between gap-4">
                                            <dt className={T.muted}>{k}</dt>
                                            <dd className={`${T.text2} truncate max-w-[180px] tabular-nums`}>{v}</dd>
                                        </div>
                                    ))}
                                </dl>

                                <div className={`border-t ${T.line} my-4`} />

                                {bookingSummary.seats.length === 0 ? (
                                    <div className="py-4">
                                        <p className={`text-sm ${T.text2}`}>No seats selected</p>
                                        <p className={`text-xs ${T.muted} mt-1`}>Up to {MAX_SEATS} seats per booking</p>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        <div>
                                            <div className="flex items-center justify-between mb-2">
                                                <span className={`text-xs ${T.text2}`}>Seats ({bookingSummary.seats.length})</span>
                                                <button
                                                    onClick={() => setSelectedSeats(new Set())}
                                                    className={`text-xs ${T.muted} hover:text-[#ededee] transition-colors cursor-pointer`}
                                                >
                                                    Clear
                                                </button>
                                            </div>
                                            <div className="flex flex-wrap gap-1.5">
                                                {bookingSummary.seats.map((seat) => (
                                                    <button
                                                        key={seat.key}
                                                        onClick={() => toggleSeat(seat.key)}
                                                        title="Remove seat"
                                                        className={`px-2 py-1 rounded-md ${T.raised} border ${T.line} text-xs tabular-nums hover:bg-[#26262b] transition-colors cursor-pointer`}
                                                    >
                                                        {seat.label}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="space-y-1.5">
                                            {Object.entries(bookingSummary.tierBreakdown).map(([tier, info]) => (
                                                <div key={tier} className="flex items-center justify-between text-xs">
                                                    <span className={`flex items-center gap-2 ${T.text2}`}>
                                                        <span className={`w-2 h-2 rounded-full ${info.dot}`} />
                                                        {tier} × {info.count}
                                                    </span>
                                                    <span className="tabular-nums">₹{info.price * info.count}</span>
                                                </div>
                                            ))}
                                        </div>

                                        {/* Ticket-stub divider */}
                                        <div className="border-t border-dashed border-white/[0.14]" />

                                        <div className="flex items-center justify-between">
                                            <span className="text-sm">Total</span>
                                            <span className="text-lg font-medium text-amber-400 tabular-nums">₹{bookingSummary.total}</span>
                                        </div>
                                    </div>
                                )}

                                <button
                                    onClick={handleBookNow}
                                    disabled={!canBook}
                                    className={`w-full mt-5 py-3 rounded-lg text-sm font-medium transition-colors cursor-pointer ${canBook
                                        ? "bg-[#ededee] text-[#111113] hover:bg-white active:scale-[0.99]"
                                        : `${T.raised} ${T.muted} border ${T.line} cursor-not-allowed`
                                        }`}
                                >
                                    {bookingMutation.isPending ? "Booking…" : selectedSeats.size > 0 ? bookLabel : "Select seats"}
                                </button>
                            </div>
                        </div>
                    </aside>
                </div>
            </section>

            {/* ── Mobile bar ── */}
            <div className={`lg:hidden fixed bottom-0 left-0 right-0 z-40 ${T.bg} border-t ${T.line}`}>
                {bookingSummary.seats.length > 0 && (
                    <div className="px-4 pt-3">
                        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                            <span className={`text-xs ${T.muted} flex-shrink-0`}>Seats</span>
                            {bookingSummary.seats.map((seat) => (
                                <span key={seat.key} className={`px-1.5 py-0.5 rounded text-xs tabular-nums ${T.raised} border ${T.line} flex-shrink-0`}>
                                    {seat.label}
                                </span>
                            ))}
                        </div>
                    </div>
                )}

                <div className="flex items-center gap-4 p-4">
                    <div className="flex-1 min-w-0">
                        {selectedSeats.size > 0 ? (
                            <>
                                <p className="text-lg font-medium text-amber-400 tabular-nums">₹{bookingSummary.total}</p>
                                <p className={`text-xs ${T.muted}`}>{selectedSeats.size} seat{selectedSeats.size > 1 ? "s" : ""} selected</p>
                            </>
                        ) : (
                            <>
                                <p className="text-sm font-medium truncate">{show.movie_title}</p>
                                <p className={`text-xs ${T.muted} tabular-nums`}>{formatTime(show.start_time)} · {show.screen_number}</p>
                            </>
                        )}
                    </div>
                    <button
                        onClick={handleBookNow}
                        disabled={!canBook}
                        className={`flex-shrink-0 px-5 py-3 rounded-lg text-sm font-medium transition-colors cursor-pointer ${canBook
                            ? "bg-[#ededee] text-[#111113] active:scale-[0.98]"
                            : `${T.raised} ${T.muted} border ${T.line} cursor-not-allowed`
                            }`}
                    >
                        {bookingMutation.isPending ? "Booking…" : selectedSeats.size > 0 ? "Book now" : "Select seats"}
                    </button>
                </div>
            </div>

            <div className="lg:hidden h-28" />

            {bookingTicket && (
                <BookingConfirmationModal
                    ticket={bookingTicket}
                    show={show}
                    seats={confirmedSeats}
                    total={confirmedTotal}
                    onClose={handleCloseConfirmation}
                />
            )}
        </div>
    );
}

/* ══════════════════════════════════════════════
   BOOKING CONFIRMATION MODAL
   ══════════════════════════════════════════════ */
function BookingConfirmationModal({
    ticket,
    show,
    seats,
    total,
    onClose,
}: {
    ticket: BookingTicket;
    show: ShowDetails;
    seats: SelectedSeatInfo[];
    total: number;
    onClose: () => void;
}) {
    const navigate = useNavigate();
    const seatLabels = seats.map((s) => s.label).join(", ");

    return (
        <div className="booking-confirm-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
            <div className="booking-confirm-modal">

                <div className="booking-confirm-header">
                    <div className="booking-confirm-logo">
                        <span className="logo-cine">CINE</span><span className="logo-book">BOOK</span>
                    </div>
                    <div className="film-strip">
                        {Array.from({ length: 8 }).map((_, i) => (<div key={i} className="film-cell" />))}
                    </div>
                </div>

                <div className="booking-confirm-body">
                    <div className="success-icon-ring">
                        <div className="success-icon-inner">
                            <Svg d={ICON.check} stroke={2.5} />
                        </div>
                    </div>

                    <h2 className="booking-confirm-title">Booking confirmed</h2>
                    <p className="booking-confirm-subtitle">Your tickets are ready</p>

                    <div className="booking-confirm-divider" />

                    <div className="booking-movie-row">
                        <img src={show.movie_poster} alt={show.movie_title} className="booking-poster" />
                        <div className="booking-movie-info">
                            <h3 className="booking-movie-title">{show.movie_title}</h3>
                            <div className="booking-movie-meta">
                                <Svg d={ICON.theater} />
                                <span>{show.theater_name}</span>
                            </div>
                            <div className="booking-movie-meta">
                                <Svg d={ICON.screen} />
                                <span>{show.screen_number}</span>
                            </div>
                        </div>
                    </div>

                    <div className="booking-confirm-divider" />

                    <div className="booking-details-grid">
                        <div className="booking-detail-cell">
                            <div className="booking-detail-icon"><Svg d={ICON.calendar} /></div>
                            <div>
                                <p className="booking-detail-label">Date</p>
                                <p className="booking-detail-value">{new Date(show.start_time).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</p>
                            </div>
                        </div>
                        <div className="booking-detail-cell booking-detail-cell--right">
                            <div className="booking-detail-icon"><Svg d={ICON.clock} /></div>
                            <div>
                                <p className="booking-detail-label">Time</p>
                                <p className="booking-detail-value">{formatTime(show.start_time)}</p>
                            </div>
                        </div>
                        <div className="booking-detail-cell" style={{ borderTop: "1px solid rgba(30,41,59,0.6)" }}>
                            <div className="booking-detail-icon"><Svg d={ICON.bag} /></div>
                            <div>
                                <p className="booking-detail-label">Seats</p>
                                <p className="booking-detail-value">{seatLabels}</p>
                            </div>
                        </div>
                        <div className="booking-detail-cell booking-detail-cell--right" style={{ borderTop: "1px solid rgba(30,41,59,0.6)" }}>
                            <div className="booking-detail-icon"><Svg d={ICON.ticket} /></div>
                            <div>
                                <p className="booking-detail-label">Tickets</p>
                                <p className="booking-detail-value">{seats.length}</p>
                            </div>
                        </div>
                    </div>

                    <div className="booking-amount-row">
                        <div className="booking-amount-icon">₹</div>
                        <div>
                            <p className="booking-amount-label">Total paid</p>
                            <p className="booking-amount-value">₹{total}</p>
                        </div>
                    </div>

                    <div className="booking-id-row">
                        <div className="booking-id-icon"><Svg d={ICON.ticket} /></div>
                        <div>
                            <p className="booking-id-label">Booking ID</p>
                            <p className="booking-id-value">{ticket.ticket_number || `BK_${ticket.booking_id}`}</p>
                        </div>
                    </div>

                    <div className="booking-confirm-actions">
                        {ticket.qrcode && (
                            <button className="booking-btn-primary" onClick={() => navigate("/bookings")}>
                                View your ticket
                                <Svg d={ICON.arrow} stroke={2} />
                            </button>
                        )}
                        <button className="booking-btn-secondary" onClick={() => navigate("/bookings")}>
                            Go to my bookings
                        </button>
                        <button className="booking-btn-secondary" onClick={onClose}>
                            Close
                        </button>
                    </div>

                    <p className="booking-confirm-footer-note">Your ticket and QR code are on the next page</p>
                </div>
            </div>
        </div>
    );
}