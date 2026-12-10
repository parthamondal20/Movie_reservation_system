import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { movies, type Movie } from "../data/movies";

/*
  Direction
  Product:   Browse a movie lineup and book a show.
  Character: dim, focused, warm.
  World:     a cinema with the house lights down, projector lamp, ticket stubs.
  Moment:    the featured poster, set as a ticket.
  Signature: the perforated (dashed) tear line, used on the poster stub and
             between the booking steps, nowhere else.

  Palette (warm graphite ramp)
    page    #100F0E   surface #181715   raised #26231F
    text    #F2EEE6 / #B5AFA4 / #8A8479
    accent  #E9A23B (hover #F2B457, text on accent #1B1206)
*/

const focusStyles =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9A23B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#100F0E]";

const bookingSteps = [
  {
    number: "01",
    title: "Find a film",
    description: "Explore movies and narrow your selection by title or genre",
  },
  {
    number: "02",
    title: "Choose a show",
    description: "Open a movie to explore its details and continue to booking",
  },
  {
    number: "03",
    title: "Review and check out",
    description: "Review your reservation details before completing checkout",
  },
];

type MovieImageProps = {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
};

function MovieImage({
  src,
  alt,
  className = "",
  priority = false,
}: MovieImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed || !src) {
    return (
      <div
        role={alt ? "img" : undefined}
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : true}
        className={`flex items-center justify-center bg-[#181715] ${className}`}
      >
        <div className="px-4 text-center">
          <svg
            aria-hidden="true"
            className="mx-auto h-10 w-10 text-[#8A8479]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <rect x="3" y="3" width="18" height="18" rx="3" />
            <path d="M7 3v18M17 3v18M3 8h4M3 16h4M17 8h4M17 16h4" />
          </svg>
          <span className="mt-3 block text-xs text-[#8A8479]">
            Artwork unavailable
          </span>
        </div>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}

function ArrowRight({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

function StarIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z" />
    </svg>
  );
}

function MovieCard({ movie }: { movie: Movie }) {
  return (
    <Link
      to={`/movies/${movie.id}`}
      className={`group flex h-full flex-col overflow-hidden rounded-xl border border-[#F2EEE6]/10 bg-[#181715] transition-colors hover:border-[#F2EEE6]/25 ${focusStyles}`}
    >
      <div className="relative aspect-[2/3] overflow-hidden bg-[#100F0E]">
        <MovieImage
          src={movie.poster}
          alt=""
          className="h-full w-full object-cover"
        />

        <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-lg bg-[#100F0E]/85 px-2 py-1 text-xs font-medium tabular-nums text-[#F2EEE6]">
          <StarIcon className="h-3 w-3 text-[#B5AFA4]" />
          <span>
            <span className="sr-only">Rating: </span>
            {movie.rating}
          </span>
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-sm font-medium leading-snug text-[#F2EEE6] sm:text-base">
          {movie.title}
        </h3>

        <p className="mt-2 text-xs leading-relaxed text-[#B5AFA4]">
          {movie.genre}
        </p>

        <p className="mt-1 text-xs tabular-nums text-[#8A8479]">
          {movie.duration}
        </p>

        <div className="mt-auto pt-4">
          <span className="flex min-h-11 items-center justify-between border-t border-[#F2EEE6]/10 text-xs font-medium text-[#B5AFA4] transition-colors group-hover:text-[#E9A23B] sm:text-sm">
            View movie
            <ArrowRight />
          </span>
        </div>
      </div>
    </Link>
  );
}

export default function Home() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedGenre, setSelectedGenre] = useState("All");
  const [activeSlide, setActiveSlide] = useState(0);

  const spotlightMovies = movies.slice(0, 3);
  const heroMovie = spotlightMovies[activeSlide] ?? spotlightMovies[0];

  const genres = [
    "All",
    ...Array.from(
      new Set(movies.map((movie) => movie.genre).filter(Boolean)),
    ).filter((genre) => genre !== "All"),
  ];

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredMovies = movies.filter((movie) => {
    const searchableText =
      `${movie.title} ${movie.genre} ${movie.description}`.toLowerCase();

    const matchesSearch = searchableText.includes(normalizedQuery);
    const matchesGenre =
      selectedGenre === "All" || movie.genre === selectedGenre;

    return matchesSearch && matchesGenre;
  });

  const hasFilters = Boolean(searchQuery) || selectedGenre !== "All";

  function resetFilters() {
    setSearchQuery("");
    setSelectedGenre("All");
  }

  return (
    <main className="min-h-screen bg-[#100F0E] font-sans text-[#F2EEE6] selection:bg-[#E9A23B] selection:text-[#1B1206]">
      {/* Compact, manually controlled featured movie */}
      {heroMovie && (
        <section
          aria-labelledby="featured-heading"
          className="border-b border-[#F2EEE6]/10"
        >
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16 lg:px-10 lg:py-20">
            <div className="max-w-2xl">
              <p className="mb-4 text-sm text-[#8A8479]">Featured movie</p>

              <h1
                id="featured-heading"
                className="font-serif text-4xl font-medium leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl"
              >
                {heroMovie.title}
              </h1>

              <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#B5AFA4]">
                <span className="inline-flex items-center gap-1 font-medium tabular-nums text-[#F2EEE6]">
                  <StarIcon className="h-4 w-4 text-[#B5AFA4]" />
                  <span>
                    <span className="sr-only">Rating: </span>
                    {heroMovie.rating}
                  </span>
                </span>

                <span>{heroMovie.genre}</span>

                <span className="tabular-nums text-[#8A8479]">
                  {heroMovie.duration}
                </span>
              </div>

              <p className="mt-6 max-w-xl text-sm leading-7 text-[#B5AFA4] sm:text-base">
                {heroMovie.description}
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  to={`/movies/${heroMovie.id}`}
                  className={`inline-flex min-h-12 items-center justify-center gap-3 rounded-lg bg-[#E9A23B] px-6 py-3 text-sm font-medium text-[#1B1206] transition-colors hover:bg-[#F2B457] ${focusStyles}`}
                >
                  View movie & book
                  <ArrowRight />
                </Link>

                <a
                  href="#movie-discovery"
                  className={`inline-flex min-h-12 items-center justify-center rounded-lg border border-[#F2EEE6]/15 px-6 py-3 text-sm font-medium text-[#F2EEE6] transition-colors hover:bg-[#F2EEE6]/5 ${focusStyles}`}
                >
                  Browse movies
                </a>
              </div>

              {spotlightMovies.length > 1 && (
                <div
                  role="group"
                  aria-label="Choose a featured movie"
                  className="mt-8 flex flex-wrap gap-2"
                >
                  {spotlightMovies.map((movie, index) => (
                    <button
                      key={movie.id}
                      type="button"
                      onClick={() => setActiveSlide(index)}
                      aria-pressed={activeSlide === index}
                      aria-label={`Feature ${movie.title}`}
                      className={`flex min-h-11 min-w-11 items-center justify-center rounded-lg border px-3 text-xs font-medium tabular-nums transition-colors ${focusStyles} ${activeSlide === index
                          ? "border-[#F2EEE6]/30 bg-[#26231F] text-[#F2EEE6]"
                          : "border-[#F2EEE6]/10 text-[#8A8479] hover:bg-[#181715] hover:text-[#B5AFA4]"
                        }`}
                    >
                      {String(index + 1).padStart(2, "0")}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* The poster as a ticket: the one rich moment on the page */}
            <div className="relative mx-auto hidden w-full max-w-[340px] lg:ml-auto lg:mr-0 lg:block">
              <div className="overflow-hidden rounded-xl border border-[#F2EEE6]/15 bg-[#181715] shadow-[0_24px_48px_-24px_rgba(0,0,0,0.7)]">
                <div className="aspect-[2/3]">
                  <MovieImage
                    src={heroMovie.poster}
                    alt={`${heroMovie.title} poster`}
                    priority
                    className="h-full w-full object-cover"
                  />
                </div>

                <div className="relative flex items-center justify-between gap-3 border-t border-dashed border-[#F2EEE6]/25 px-4 py-4">
                  <span
                    aria-hidden="true"
                    className="absolute -left-2 -top-2 h-4 w-4 rounded-full bg-[#100F0E]"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute -right-2 -top-2 h-4 w-4 rounded-full bg-[#100F0E]"
                  />
                  <span className="text-xs text-[#8A8479]">Release date</span>
                  <span className="text-sm font-medium tabular-nums text-[#F2EEE6]">
                    {heroMovie.release_date}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Discovery is the primary homepage task */}
      <section
        id="movie-discovery"
        aria-labelledby="movies-heading"
        className="mx-auto max-w-7xl scroll-mt-24 px-5 py-12 sm:px-8 sm:py-16 lg:px-10"
      >
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <h2
              id="movies-heading"
              className="font-serif text-2xl font-medium tracking-tight sm:text-3xl"
            >
              Browse the lineup
            </h2>
            <p className="mt-3 text-sm leading-6 text-[#B5AFA4]">
              Search by title or genre, then open a movie to book
            </p>
          </div>

          <Link
            to="/movies"
            className={`inline-flex min-h-11 shrink-0 items-center gap-2 self-start rounded-lg text-sm font-medium text-[#B5AFA4] transition-colors hover:text-[#F2EEE6] ${focusStyles}`}
          >
            All movies
            <ArrowRight />
          </Link>
        </div>

        {/* Search and filters sit directly on the page */}
        <div className="mt-8">
          <label
            htmlFor="movie-search"
            className="mb-2 block text-sm font-medium text-[#B5AFA4]"
          >
            Search movies
          </label>

          <div className="relative">
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#8A8479]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              strokeLinecap="round"
            >
              <circle cx="10.5" cy="10.5" r="6.5" />
              <path d="m16 16 4.5 4.5" />
            </svg>

            <input
              id="movie-search"
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Title, genre or keyword"
              aria-controls="movie-results"
              className="min-h-12 w-full rounded-lg border border-[#F2EEE6]/15 bg-[#181715] py-3 pl-12 pr-4 text-base text-[#F2EEE6] transition-colors placeholder:text-[#8A8479] focus:border-[#E9A23B] focus:outline-none focus:ring-2 focus:ring-[#E9A23B]/30"
            />
          </div>

          <fieldset className="mt-6">
            <legend className="mb-3 text-sm font-medium text-[#B5AFA4]">
              Filter by genre
            </legend>

            <div className="flex flex-wrap gap-2">
              {genres.map((genre) => (
                <button
                  key={genre}
                  type="button"
                  aria-pressed={selectedGenre === genre}
                  aria-controls="movie-results"
                  onClick={() => setSelectedGenre(genre)}
                  className={`min-h-11 rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${focusStyles} ${selectedGenre === genre
                      ? "border-[#F2EEE6]/30 bg-[#26231F] text-[#F2EEE6]"
                      : "border-[#F2EEE6]/10 text-[#B5AFA4] hover:border-[#F2EEE6]/25 hover:bg-[#181715]"
                    }`}
                >
                  {genre}
                </button>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="mb-6 mt-8 flex min-h-11 items-center justify-between gap-3 border-t border-[#F2EEE6]/10 pt-4">
          <p
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="text-sm text-[#B5AFA4]"
          >
            <span className="font-medium tabular-nums text-[#F2EEE6]">
              {filteredMovies.length}
            </span>{" "}
            {filteredMovies.length === 1 ? "movie" : "movies"}
            {hasFilters ? " matching your filters" : " to explore"}
          </p>

          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className={`min-h-11 shrink-0 rounded-lg px-3 text-sm font-medium text-[#B5AFA4] transition-colors hover:text-[#F2EEE6] ${focusStyles}`}
            >
              Clear filters
            </button>
          )}
        </div>

        <div id="movie-results">
          {filteredMovies.length > 0 ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 lg:gap-6">
              {filteredMovies.map((movie) => (
                <MovieCard key={movie.id} movie={movie} />
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[#F2EEE6]/20 bg-[#181715] px-6 py-16 text-center">
              <h3 className="font-serif text-xl font-medium">
                {movies.length === 0
                  ? "The lineup is on its way"
                  : "No matching movies"}
              </h3>

              <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[#B5AFA4]">
                {movies.length === 0
                  ? "Check back soon for movies to explore"
                  : "Try another title or genre, or clear your filters to see the full lineup"}
              </p>

              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className={`mt-6 min-h-12 rounded-lg bg-[#E9A23B] px-6 py-3 text-sm font-medium text-[#1B1206] transition-colors hover:bg-[#F2B457] ${focusStyles}`}
                >
                  Reset filters
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Useful guidance instead of unsupported feature claims */}
      <section
        aria-labelledby="booking-heading"
        className="border-y border-[#F2EEE6]/10 bg-[#141311]"
      >
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:px-10">
          <h2
            id="booking-heading"
            className="mb-10 max-w-xl font-serif text-2xl font-medium tracking-tight sm:text-3xl"
          >
            How booking works
          </h2>

          {/* The tear line: the perforated divider is this page's signature */}
          <ol className="grid gap-8 md:grid-cols-3">
            {bookingSteps.map((step) => (
              <li
                key={step.number}
                className="border-t border-dashed border-[#F2EEE6]/25 pt-6"
              >
                <span
                  aria-hidden="true"
                  className="mb-4 block text-sm tabular-nums text-[#8A8479]"
                >
                  {step.number}
                </span>

                <h3 className="text-base font-medium text-[#F2EEE6]">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-[#B5AFA4]">
                  {step.description}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Restrained final CTA */}
      <section
        aria-labelledby="cta-heading"
        className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:px-10"
      >
        <div className="flex flex-col items-start justify-between gap-6 rounded-xl border border-[#F2EEE6]/10 bg-[#181715] p-6 sm:p-8 md:flex-row md:items-center">
          <div>
            <h2
              id="cta-heading"
              className="font-serif text-xl font-medium tracking-tight sm:text-2xl"
            >
              Find a film for tonight
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#B5AFA4]">
              Explore the lineup and find something worth the big screen
            </p>
          </div>

          <Link
            to="/movies"
            className={`inline-flex min-h-12 w-full shrink-0 items-center justify-center gap-3 rounded-lg bg-[#E9A23B] px-6 py-3 text-sm font-medium text-[#1B1206] transition-colors hover:bg-[#F2B457] md:w-auto ${focusStyles}`}
          >
            Explore movies
            <ArrowRight />
          </Link>
        </div>
      </section>
    </main>
  );
}