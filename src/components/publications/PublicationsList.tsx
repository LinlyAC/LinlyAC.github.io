'use client';

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    MagnifyingGlassIcon,
    BookOpenIcon,
    ClipboardDocumentIcon,
    DocumentTextIcon
} from '@heroicons/react/24/outline';
import { Publication } from '@/types/publication';
import { PublicationPageConfig } from '@/types/page';
import { cn } from '@/lib/utils';
import { useMessages } from '@/lib/i18n/useMessages';
import FormattedBibTeXText from './FormattedBibTeXText';
import PublicationImagePreview from './PublicationImagePreview';

interface PublicationsListProps {
    config: PublicationPageConfig;
    publications: Publication[];
    googleScholarUrl?: string;
    embedded?: boolean;
}

function filterType(pub: Publication) {
    return pub.arxivId && pub.type === 'preprint' ? 'arXiv' : pub.type;
}

export default function PublicationsList({ config, publications, googleScholarUrl, embedded = false }: PublicationsListProps) {
    const messages = useMessages();
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedYear, setSelectedYear] = useState<number | 'all'>('all');
    const [selectedType, setSelectedType] = useState('all');
    const [expandedBibtexId, setExpandedBibtexId] = useState<string | null>(null);
    const [expandedAbstractId, setExpandedAbstractId] = useState<string | null>(null);

    // Extract unique years and types for filters
    const years = useMemo(() => {
        const uniqueYears = Array.from(new Set(publications.map(p => p.year)));
        return uniqueYears.sort((a, b) => b - a);
    }, [publications]);

    const types = useMemo(() => {
        const available = new Set<string>(publications.map(filterType));
        const labels = messages.publications.typeLabels;
        return Array.from(new Set([...Object.keys(labels), ...available]))
            .filter(type => available.has(type))
            .map(type => ({ type, label: labels[type] ?? type.replaceAll('-', ' ') }));
    }, [publications, messages]);

    const groups = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        const byYear = new Map<number, { papers: Publication[]; counts: Map<string, number> }>();

        for (const pub of publications) {
            if (selectedYear !== 'all' && pub.year !== selectedYear) continue;
            const type = filterType(pub);
            if (selectedType !== 'all' && type !== selectedType) continue;

            const matchesSearch = !query ||
                pub.title.toLowerCase().includes(query) ||
                pub.authors.some(author => author.name.toLowerCase().includes(query)) ||
                pub.journal?.toLowerCase().includes(query) ||
                pub.conference?.toLowerCase().includes(query) ||
                pub.arxivId?.includes(query) ||
                pub.keywords?.some(keyword => keyword.toLowerCase().includes(query));
            if (!matchesSearch) continue;

            let group = byYear.get(pub.year);
            if (!group) {
                group = { papers: [], counts: new Map() };
                byYear.set(pub.year, group);
            }
            group.papers.push(pub);
            group.counts.set(type, (group.counts.get(type) ?? 0) + 1);
        }

        return Array.from(byYear.entries()).sort(([a], [b]) => b - a);
    }, [publications, searchQuery, selectedYear, selectedType]);

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
        >
            <div className="mb-6">
                <h1 className={`${embedded ? "text-2xl" : "text-4xl"} font-serif font-bold text-primary mb-3`}>{config.title}</h1>
                {config.description && (
                    <p className="text-base leading-relaxed text-neutral-600 dark:text-neutral-500">
                        {config.description.split(/(Google Scholar)/).map((text, index) =>
                            text === 'Google Scholar' && googleScholarUrl ? (
                                <a
                                    key={index}
                                    href={googleScholarUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="whitespace-nowrap font-medium text-accent-dark underline decoration-1 underline-offset-4 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                                >
                                    {text}
                                </a>
                            ) : text
                        )}
                    </p>
                )}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:gap-5">
                <div className="relative min-w-0 flex-1">
                    <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-neutral-400" />
                    <input
                        type="search"
                        aria-label={messages.publications.searchPlaceholder}
                        placeholder={messages.publications.searchPlaceholder}
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className="h-11 w-full pl-10 pr-3 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 placeholder:text-sm focus:ring-2 focus:ring-accent focus:border-transparent focus:outline-none"
                    />
                </div>
                <div role="group" aria-label={messages.publications.type}
                    className="flex flex-wrap gap-1 rounded-xl bg-neutral-100 dark:bg-neutral-800 p-1">
                    {[{ type: 'all', label: messages.publications.allTypes }, ...types].map(({ type, label }) => (
                        <button
                            key={type}
                            type="button"
                            aria-pressed={selectedType === type}
                            onClick={() => setSelectedType(type)}
                            className={cn(
                                "grow rounded-lg h-9 px-1.5 sm:px-3 text-[13px] sm:text-sm font-medium transition-colors focus-visible:outline-accent",
                                selectedType === type
                                    ? "bg-white dark:bg-neutral-900 shadow-sm text-primary"
                                    : "text-neutral-600 dark:text-neutral-500 hover:text-primary"
                            )}
                        >
                            {label}
                        </button>
                    ))}
                </div>
            </div>

            <div
                role="group"
                aria-label={messages.publications.year}
                className="flex flex-wrap justify-between gap-x-1 sm:justify-start sm:gap-x-6 mt-3 mb-2 border-b border-neutral-200 dark:border-neutral-800"
            >
                {(['all', ...years] as const).map(year => (
                    <button
                        key={year}
                        type="button"
                        aria-label={year === 'all' ? messages.publications.allYears : undefined}
                        aria-pressed={selectedYear === year}
                        onClick={() => setSelectedYear(year)}
                        className={cn(
                            "border-b-2 py-2 text-[13px] sm:text-sm font-medium tabular-nums transition-colors",
                            selectedYear === year
                                ? "border-accent text-primary"
                                : "border-transparent text-neutral-500 hover:text-primary hover:border-accent/50"
                        )}
                    >
                        {year === 'all' ? (
                            <>
                                <span className="sm:hidden">{messages.common.all}</span>
                                <span className="hidden sm:inline">{messages.publications.allYears}</span>
                            </>
                        ) : year}
                    </button>
                ))}
            </div>

            {groups.length === 0 && (
                <div className="text-center py-12 text-neutral-500">
                    {messages.publications.noResults}
                </div>
            )}
            {groups.map(([year, { papers, counts }]) => (
                <section key={year} aria-labelledby={`publications-${year}`} className="mb-8 last:mb-0">
                    <div className="sticky top-16 lg:top-20 z-10 flex items-center gap-2 min-[360px]:gap-3 sm:gap-5 py-4 bg-background/95 backdrop-blur-sm">
                        <h2 id={`publications-${year}`} className="font-serif text-2xl sm:text-3xl font-bold text-primary">
                            {year}
                        </h2>
                        <span aria-hidden="true" className="h-px flex-1 bg-neutral-200 dark:bg-neutral-800" />
                        <ul className="flex flex-wrap justify-end items-center gap-y-1 text-xs sm:text-sm text-neutral-500">
                            {types.map(({ type, label }) => counts.has(type) && (
                                <li key={type} className="whitespace-nowrap px-1 min-[360px]:px-2 sm:px-3 first:pl-0 last:pr-0 border-l first:border-0 border-neutral-200 dark:border-neutral-700">
                                    {label}{' '}
                                    <span className="sm:ml-0.5 tabular-nums font-semibold text-primary">{counts.get(type)}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div className="space-y-6">
                        {papers.map((pub, index) => (
                            <motion.div
                                key={pub.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.4, delay: 0.05 * Math.min(index, 4) }}
                                className="bg-white dark:bg-neutral-900 p-6 rounded-xl shadow-sm border border-neutral-200 dark:border-neutral-800 hover:shadow-md transition-all duration-200"
                            >
                                <div className="flex flex-col md:flex-row gap-6">
                                    {pub.preview && (
                                        <PublicationImagePreview preview={pub.preview} title={pub.title} />
                                    )}
                                    <div className="min-w-0 flex-grow">
                                        <h3 className={`${embedded ? "text-lg" : "text-xl"} font-semibold text-primary mb-2 leading-tight`}>
                                            <FormattedBibTeXText nodes={pub.titleNodes} fallback={pub.title} />
                                        </h3>
                                        <p className={`${embedded ? "text-sm" : "text-base"} text-neutral-600 dark:text-neutral-400 mb-2`}>
                                            {pub.authors.map((author, idx) => (
                                                <span key={idx}>
                                                    <span className={author.isHighlighted ? 'font-semibold text-accent' : undefined}>
                                                        {author.name}
                                                    </span>
                                                    {author.isHighlighted && author.isCorresponding && (
                                                        <sup className="text-accent">†</sup>
                                                    )}
                                                    {idx < pub.authors.length - 1 && ', '}
                                                </span>
                                            ))}
                                        </p>
                                        <p className="text-sm font-medium text-neutral-800 dark:text-neutral-600 mb-3">
                                            {pub.journal || pub.conference} {pub.year}{' '}
                                            {pub.language === 'Chinese' && (
                                                <span className="inline-block font-normal text-neutral-500">{messages.publications.inChinese(pub.ccfTier)}</span>
                                            )}
                                        </p>

                                        {pub.description && (
                                            <p className="text-sm text-highlight mb-4 line-clamp-3">
                                                {pub.description}
                                            </p>
                                        )}

                                        <div className="flex flex-wrap gap-2 mt-auto">
                                            {(pub.arxivId || pub.doi) && (
                                                <a
                                                    href={pub.arxivId ? `https://arxiv.org/abs/${pub.arxivId}` : `https://doi.org/${pub.doi}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center px-3 py-1 rounded-md text-xs font-medium bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-accent hover:text-white transition-colors"
                                                >
                                                    {pub.arxivId ? 'arXiv' : 'DOI'}
                                                </a>
                                            )}
                                            {pub.code && (
                                                <a
                                                    href={pub.code}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center px-3 py-1 rounded-md text-xs font-medium bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-accent hover:text-white transition-colors"
                                                >
                                                    {messages.publications.code}
                                                </a>
                                            )}
                                            {pub.abstract && (
                                                <button
                                                    aria-expanded={expandedAbstractId === pub.id}
                                                    onClick={() => setExpandedAbstractId(expandedAbstractId === pub.id ? null : pub.id)}
                                                    className={cn(
                                                        "inline-flex items-center px-3 py-1 rounded-md text-xs font-medium transition-colors",
                                                        expandedAbstractId === pub.id
                                                            ? "bg-accent text-white"
                                                            : "bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-accent hover:text-white"
                                                    )}
                                                >
                                                    <DocumentTextIcon className="h-3 w-3 mr-1.5" />
                                                    {messages.publications.abstract}
                                                </button>
                                            )}
                                            {pub.bibtex && (
                                                <button
                                                    onClick={() => setExpandedBibtexId(expandedBibtexId === pub.id ? null : pub.id)}
                                                    className={cn(
                                                        "inline-flex items-center px-3 py-1 rounded-md text-xs font-medium transition-colors",
                                                        expandedBibtexId === pub.id
                                                            ? "bg-accent text-white"
                                                            : "bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-accent hover:text-white"
                                                    )}
                                                >
                                                    <BookOpenIcon className="h-3 w-3 mr-1.5" />
                                                    {messages.publications.bibtex}
                                                </button>
                                            )}
                                        </div>

                                        <AnimatePresence>
                                            {expandedAbstractId === pub.id && pub.abstract ? (
                                                <motion.div
                                                    key="abstract"
                                                    initial={{ opacity: 0, height: 0 }}
                                                    animate={{ opacity: 1, height: 'auto' }}
                                                    exit={{ opacity: 0, height: 0 }}
                                                    className="overflow-hidden mt-4"
                                                >
                                                    <div className="bg-neutral-50 dark:bg-neutral-800 rounded-lg p-4 border border-neutral-200 dark:border-neutral-700">
                                                        <p className="text-sm text-neutral-600 dark:text-neutral-500 leading-relaxed [overflow-wrap:anywhere]">
                                                            {pub.abstract}
                                                        </p>
                                                    </div>
                                                </motion.div>
                                            ) : null}
                                            {expandedBibtexId === pub.id && pub.bibtex ? (
                                                <motion.div
                                                    key="bibtex"
                                                    initial={{ opacity: 0, height: 0 }}
                                                    animate={{ opacity: 1, height: 'auto' }}
                                                    exit={{ opacity: 0, height: 0 }}
                                                    className="overflow-hidden mt-4"
                                                >
                                                    <div className="relative bg-neutral-50 dark:bg-neutral-800 rounded-lg p-4 border border-neutral-200 dark:border-neutral-700">
                                                        <pre className="text-xs text-neutral-600 dark:text-neutral-500 overflow-x-auto whitespace-pre-wrap font-mono">
                                                            {pub.bibtex}
                                                        </pre>
                                                        <button
                                                            onClick={() => {
                                                                navigator.clipboard.writeText(pub.bibtex || '');
                                                                // Optional: Show copied feedback
                                                            }}
                                                            className="absolute top-2 right-2 p-1.5 rounded-md bg-white dark:bg-neutral-700 text-neutral-500 hover:text-accent shadow-sm border border-neutral-200 dark:border-neutral-600 transition-colors"
                                                            title={messages.common.copyToClipboard}
                                                        >
                                                            <ClipboardDocumentIcon className="h-4 w-4" />
                                                        </button>
                                                    </div>
                                                </motion.div>
                                            ) : null}
                                        </AnimatePresence>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </section>
            ))}
        </motion.div>
    );
}
