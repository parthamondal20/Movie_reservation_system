import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { getMovieById } from "../services/movies";
import Loader from "../components/Loader";
import { useQuery } from "@tanstack/react-query";

/*
  Same direction as Home: dim, focused, warm. Cinema with the house lights down.
  Palette: page #100F0E, surface #181715, raised #26231F,
           text #F2EEE6 / #B5AFA4 / #8A8479, accent #E9A23B (hover #F2B457).
  Signature: the dashed tear line, here between the quick info and the booking action.
*/

const focusStyles =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9A23B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#100F0E]";

interface Movie {
    id: number;
    title: string;
    description: string;
    release_date: string;
    duration: string;
    genre: string;
    rating: number;
    poster: string;
}

function TicketIcon({ className = "h-4 w-4" }: { className?: string }) {
    return (
        <svg
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            className={className}
        >
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 6v.75m0 3v.75m0 3v.75m0 3V18m-9-5.25h5.25M7.5 15h3M3.375 5.25c-.621 0-1.125.504-1.125 1.125v3.026a2.999 2.999 0 0 1 0 5.198v3.026c0 .621.504 1.125 1.125 1.125h17.25c.621 0 1.125-.504 1.125-1.125v-3.026a2.999 2.999 0 0 1 0-5.198V6.375c0-.621-.504-1.125-1.125-1.125H3.375Z" />
        </svg>
    );
}

export default function MoviePage() {
    const { movie_id } = useParams();
    const {
        data: movie,
        isLoading,
        isError
    } = useQuery({
        queryKey: ["movie", movie_id],
        queryFn: () => getMovieById(Number(movie_id)),
        enabled: !!movie_id
    })
    /* ── Loading State ── */
    if (isLoading) return <Loader />;

    /* ── Error / Not Found State ── */
    if (isError || !movie) {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center bg-[#100F0E] px-5 pt-16 text-center">
                <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-xl border border-[#F2EEE6]/10 bg-[#181715]">
                    <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-8 w-8 text-[#8A8479]">
                        <path strokeLinecap="round" strokeLinejoin="round" d="m15.75 10.5 4.72-4.72a.75.75 0 0 1 1.28.53v11.38a.75.75 0 0 1-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 0 0 2.25-2.25v-9a2.25 2.25 0 0 0-2.25-2.25h-9A2.25 2.25 0 0 0 2.25 7.5v9a2.25 2.25 0 0 0 2.25 2.25Z" />
                    </svg>
                </div>
                <h2 className="mb-2 font-serif text-xl font-medium text-[#F2EEE6]">Movie not found</h2>
                <p className="mb-6 max-w-sm text-sm leading-6 text-[#B5AFA4]">The movie you’re looking for doesn’t exist or has been removed</p>
                <Link
                    to="/movies"
                    className={`inline-flex min-h-11 items-center rounded-lg border border-[#F2EEE6]/15 px-5 text-sm font-medium text-[#F2EEE6] transition-colors hover:bg-[#F2EEE6]/5 ${focusStyles}`}
                >
                    Browse movies
                </Link>
            </div>
        );
    }

    const releaseDate = new Date(movie.release_date).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
    });

    return (
        <div className="min-h-screen bg-[#100F0E] text-[#F2EEE6] selection:bg-[#E9A23B] selection:text-[#1B1206]">
            {/* ── Hero: poster and movie info on a plain page ── */}
            <section className="border-b border-[#F2EEE6]/10">
                <div className="mx-auto max-w-6xl px-5 pb-12 pt-28 sm:px-8 sm:pb-16">
                    {/* Breadcrumb */}
                    <nav aria-label="Breadcrumb" className="mb-8 flex items-center gap-2 text-sm text-[#8A8479]">
                        <Link
                            to="/movies"
                            className={`rounded transition-colors hover:text-[#F2EEE6] ${focusStyles}`}
                        >
                            Movies
                        </Link>
                        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                            <path d="m9 6 6 6-6 6" />
                        </svg>
                        <span className="max-w-[200px] truncate text-[#B5AFA4]" aria-current="page">{movie.title}</span>
                    </nav>

                    <div className="flex flex-col gap-8 sm:flex-row sm:gap-12">
                        {/* Poster: the one rich moment on the page */}
                        <div className="mx-auto flex-shrink-0 sm:mx-0">
                            <img
                                src={movie.poster}
                                alt={movie.title}
                                className="aspect-[2/3] h-auto w-56 rounded-xl border border-[#F2EEE6]/15 object-cover shadow-[0_24px_48px_-24px_rgba(0,0,0,0.7)] sm:w-72"
                            />
                        </div>

                        {/* Movie details */}
                        <div className="flex flex-col justify-center text-center sm:text-left">
                            <h1 className="font-serif text-3xl font-medium leading-[1.05] tracking-tight sm:text-4xl lg:text-5xl">
                                {movie.title}
                            </h1>

                            {/* Meta */}
                            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm text-[#B5AFA4] sm:justify-start">
                                <span>{movie.genre}</span>
                                <span className="tabular-nums text-[#8A8479]">{movie.duration}</span>
                                <span className="font-medium tabular-nums text-[#F2EEE6]">
                                    <span className="sr-only">Rating: </span>
                                    {movie.rating}/10
                                </span>
                            </div>

                            {/* Release date */}
                            <p className="mt-4 text-sm text-[#8A8479]">
                                Release date{" "}
                                <span className="tabular-nums text-[#B5AFA4]">{releaseDate}</span>
                            </p>

                            {/* Description */}
                            <p className="mt-6 max-w-xl text-sm leading-7 text-[#B5AFA4] sm:text-base">
                                {movie.description}
                            </p>

                            {/* Book Tickets Button (Desktop) */}
                            <div className="mt-8 hidden gap-3 sm:flex">
                                <Link
                                    to={`/movies/${movie_id}/shows`}
                                    className={`inline-flex min-h-12 items-center gap-3 rounded-lg bg-[#E9A23B] px-6 py-3 text-sm font-medium text-[#1B1206] transition-colors hover:bg-[#F2B457] ${focusStyles}`}
                                >
                                    <TicketIcon />
                                    Book tickets
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── Details: about, cast and crew, quick info ── */}
            <section className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
                <div className="grid grid-cols-1 gap-12 lg:grid-cols-3">
                    {/* Left column */}
                    <div className="space-y-12 lg:col-span-2">
                        {/* About the movie */}
                        <div>
                            <h2 className="mb-4 font-serif text-xl font-medium tracking-tight">
                                About the movie
                            </h2>
                            <p className="max-w-2xl text-sm leading-7 text-[#B5AFA4] sm:text-base">
                                {movie.description}
                            </p>
                        </div>

                        {/* Cast and crew (no data yet) */}
                        <div>
                            <h2 className="mb-4 font-serif text-xl font-medium tracking-tight">
                                Cast & crew
                            </h2>
                            <p className="border-t border-[#F2EEE6]/10 pt-4 text-sm text-[#8A8479]">
                                Cast and crew details are coming soon
                            </p>
                        </div>
                    </div>

                    {/* Right column: quick info */}
                    <div className="lg:col-span-1">
                        <div className="sticky top-24 rounded-xl border border-[#F2EEE6]/10 bg-[#181715]">
                            <div className="p-6">
                                <h3 className="mb-4 text-sm font-medium text-[#B5AFA4]">
                                    Quick info
                                </h3>
                                <dl className="divide-y divide-[#F2EEE6]/10">
                                    <div className="flex items-center justify-between py-3">
                                        <dt className="text-sm text-[#8A8479]">Genre</dt>
                                        <dd className="text-sm font-medium text-[#F2EEE6]">{movie.genre}</dd>
                                    </div>
                                    <div className="flex items-center justify-between py-3">
                                        <dt className="text-sm text-[#8A8479]">Duration</dt>
                                        <dd className="text-sm font-medium tabular-nums text-[#F2EEE6]">{movie.duration}</dd>
                                    </div>
                                    <div className="flex items-center justify-between py-3">
                                        <dt className="text-sm text-[#8A8479]">Rating</dt>
                                        <dd className="text-sm font-medium tabular-nums text-[#F2EEE6]">{movie.rating}/10</dd>
                                    </div>
                                    <div className="flex items-center justify-between py-3">
                                        <dt className="text-sm text-[#8A8479]">Release</dt>
                                        <dd className="text-sm font-medium tabular-nums text-[#F2EEE6]">{releaseDate}</dd>
                                    </div>
                                </dl>
                            </div>

                            {/* Tear line, then the booking action */}
                            <div className="relative border-t border-dashed border-[#F2EEE6]/25 p-6">
                                <span
                                    aria-hidden="true"
                                    className="absolute -left-2 -top-2 h-4 w-4 rounded-full bg-[#100F0E]"
                                />
                                <span
                                    aria-hidden="true"
                                    className="absolute -right-2 -top-2 h-4 w-4 rounded-full bg-[#100F0E]"
                                />
                                <Link
                                    to={`/movies/${movie.id}/shows`}
                                    className={`flex min-h-12 w-full items-center justify-center gap-3 rounded-lg bg-[#E9A23B] px-6 py-3 text-sm font-medium text-[#1B1206] transition-colors hover:bg-[#F2B457] ${focusStyles}`}
                                >
                                    <TicketIcon />
                                    Book tickets
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── Sticky mobile bottom bar ── */}
            <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#F2EEE6]/10 bg-[#100F0E] p-4 sm:hidden">
                <div className="flex items-center gap-4">
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-[#F2EEE6]">{movie.title}</p>
                        <p className="text-xs text-[#8A8479]">{movie.genre} · {movie.duration}</p>
                    </div>
                    <Link
                        to={`/movies/${movie.id}/shows`}
                        className={`inline-flex min-h-11 flex-shrink-0 items-center rounded-lg bg-[#E9A23B] px-6 text-sm font-medium text-[#1B1206] transition-colors hover:bg-[#F2B457] ${focusStyles}`}
                    >
                        Book tickets
                    </Link>
                </div>
            </div>

            {/* Spacer for mobile sticky bar */}
            <div className="h-20 sm:hidden" />
        </div>
    );
}