import Link from "next/link";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import PracticeLink from "@/components/PracticeLink";
import { resolveInterfaceLocale } from "@/lib/interfaceLocaleRegistry";
import {
  resolveKnowledgeContentLocale,
  resolveKnowledgeLanguage,
} from "@/lib/knowledgeLanguage";
import { lessonPath, readAddress, withAddressQuery } from "@/lib/lessonAddress";
import { pageMetadata, wordWords } from "@/lib/pageMetadata";
import { preservedLearnerContextQuery } from "@/lib/proficiencyContext";
import { findWordAtAddress } from "@/lib/vocabularyAddress";
import { withVocabularyCharacterDisplayFallback, loadVocabularyCharacterDelivery } from "@/lib/vocabularyCharacterDelivery";
import { loadPublishedCharacterOverviews, withPublishedCharacterFacts } from "@/lib/vocabularyCharacterFacts";
import { loadVocabularyDetail } from "@/lib/vocabularyDetail";
import { posLabel } from "@/lib/vocabularyPosLabels";
import { loadVocabularyWordLinks } from "@/lib/vocabularyWordLinks";
import VocabularyDetailView from "./VocabularyDetailView";
import { vocabularyDetailLabelsFor } from "./VocabularyDetailLabels";
import styles from "./VocabularyDetail.module.css";

type Props = {
  params: Promise<{ publicId: string }>;
  searchParams?: Promise<{
    uiLang?: string;
    lang?: string;
    knowledgeLang?: string;
    levelSystem?: string;
    level?: string;
  }>;
};

export async function generateMetadata({ params, searchParams }: Props) {
  const [{ publicId: part }, query] = await Promise.all([params, searchParams]);
  const address = readAddress(part);
  const word = await findWordAtAddress(address);
  if (word.status !== "FOUND") return {};
  const { code } = resolveInterfaceLocale(query?.uiLang, query?.lang);
  const result = await loadVocabularyDetail(word.publicId, resolveKnowledgeContentLocale(code, resolveKnowledgeLanguage(query?.knowledgeLang)));
  if (result.status !== "FOUND") return {};
  // Only a word that shares its written form with another one is still shown at its id.
  const path = address === word.publicId ? `/knowledge/vocabulary/${address}` : lessonPath("vocabulary", address);
  return pageMetadata(wordWords(result.detail, code, posLabel), code, path);
}

export default async function VocabularyDetailPage({ params, searchParams }: Props) {
  const address = readAddress((await params).publicId);
  const query = await searchParams;
  const interfaceLocale = resolveInterfaceLocale(query?.uiLang, query?.lang);
  const knowledgeLanguage = resolveKnowledgeLanguage(query?.knowledgeLang);
  const knowledgeContentLocale = resolveKnowledgeContentLocale(interfaceLocale.code, knowledgeLanguage);
  const labels = vocabularyDetailLabelsFor(interfaceLocale.code);
  const learnerContextQuery = preservedLearnerContextQuery({
    uiLang: query?.uiLang,
    lang: query?.lang,
    knowledgeLang: knowledgeLanguage,
    levelSystem: query?.levelSystem,
    level: query?.level,
  });

  const word = await findWordAtAddress(address);
  if (word.status === "NOT_FOUND") notFound();
  // Words written alike: the search results tell them apart.
  if (word.status === "SEVERAL") {
    redirect(withAddressQuery("/knowledge", { ...learnerContextQuery, q: address, family: "vocabulary", searchBy: "written" }));
  }
  const publicId = word.status === "FOUND" ? word.publicId : null;
  const [result, characterResult] = await Promise.all([
    publicId ? loadVocabularyDetail(publicId, knowledgeContentLocale) : { status: "DATABASE_ERROR" as const },
    publicId ? loadVocabularyCharacterDelivery(publicId, interfaceLocale.code) : { status: "UNAVAILABLE" as const },
  ]);

  if (result.status === "NOT_FOUND" || result.status === "INVALID_INPUT") notFound();

  if (result.status !== "FOUND") {
    return (
      <main className={styles.page} dir={interfaceLocale.direction}>
        <Link
          href={{ pathname: "/knowledge", query: learnerContextQuery }}
          className={styles.backLink}
        >
          ← {labels.back}
        </Link>
        <p className={styles.unavailable}>{labels.unavailable}</p>
      </main>
    );
  }

  if (address === publicId) {
    // An old address. A word that shares its written form with another one stays here.
    const written = await findWordAtAddress(readAddress(encodeURIComponent(result.detail.displayForm)));
    if (written.status === "FOUND" && written.publicId === publicId) {
      permanentRedirect(withAddressQuery(lessonPath("vocabulary", result.detail.displayForm), query));
    }
  }

  const projectedCharacters = withVocabularyCharacterDisplayFallback(
    result.detail,
    characterResult.status === "FOUND" ? characterResult.characters : [],
  );
  const [wordLinks, characterOverviews] = await Promise.all([
    loadVocabularyWordLinks(result.detail, interfaceLocale.code, learnerContextQuery),
    loadPublishedCharacterOverviews(projectedCharacters.map((row) => row.character.glyph)),
  ]);
  const characters = withPublishedCharacterFacts(
    projectedCharacters, characterOverviews, result.detail.hanViet?.text ?? null,
  );

  return (
    <VocabularyDetailView
      detail={result.detail}
      characters={characters}
      interfaceLocaleCode={interfaceLocale.code}
      interfaceDirection={interfaceLocale.direction}
      knowledgeLanguage={knowledgeLanguage}
      learnerContextQuery={learnerContextQuery}
      wordLinks={wordLinks}
      practiceLink={<PracticeLink id={result.detail.publicId} locale={interfaceLocale.code}
        context={learnerContextQuery} />}
    />
  );
}
