import type { Project } from '../../types';
import { blocksToText, countWords, ensureBlocks } from './blocks';

export interface GlobalSearchOptions {
  caseSensitive?: boolean;
  wholeWord?: boolean;
  protectMentions?: boolean;
}

export interface GlobalSearchMatch {
  actId: string;
  actTitle: string;
  chapterId: string;
  chapterTitle: string;
  sceneId: string;
  sceneTitle: string;
  blockId: string;
  blockIndex: number;
  start: number;
  end: number;
  snippetBefore: string;
  matchedText: string;
  snippetAfter: string;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildSearchRegex(query: string, options?: GlobalSearchOptions): RegExp | null {
  if (!query) return null;
  const escaped = escapeRegExp(query);
  const pattern = options?.wholeWord ? `\\b${escaped}\\b` : escaped;
  const flags = options?.caseSensitive ? 'g' : 'gi';
  return new RegExp(pattern, flags);
}

function getMentionRanges(text: string): Array<[number, number]> {
  const ranges: Array<[number, number]> = [];
  const mentionRe = /@[\p{L}\p{N}_-]+(?:\s+[\p{L}\p{N}_-]+)?/gu;
  let m: RegExpExecArray | null;
  while ((m = mentionRe.exec(text)) !== null) {
    ranges.push([m.index, m.index + m[0].length]);
  }
  return ranges;
}

function overlapsMention(start: number, end: number, ranges: Array<[number, number]>): boolean {
  return ranges.some(([rStart, rEnd]) => start < rEnd && end > rStart);
}

export function searchProjectManuscript(
  project: Project,
  query: string,
  options: GlobalSearchOptions = {}
): GlobalSearchMatch[] {
  const regex = buildSearchRegex(query, options);
  if (!regex) return [];

  const protectMentions = options.protectMentions !== false;
  const matches: GlobalSearchMatch[] = [];

  for (const act of project.acts) {
    for (const chapter of act.chapters) {
      for (const scene of chapter.scenes) {
        const blocks = ensureBlocks(scene.content ?? '', scene.blocks, scene.id);
        blocks.forEach((block, blockIndex) => {
          const text = block.text || '';
          if (!text) return;

          const mentionRanges = protectMentions ? getMentionRanges(text) : [];
          regex.lastIndex = 0;

          let m: RegExpExecArray | null;
          while ((m = regex.exec(text)) !== null) {
            if (m[0].length === 0) {
              regex.lastIndex++;
              continue;
            }
            const start = m.index;
            const end = start + m[0].length;

            if (protectMentions && overlapsMention(start, end, mentionRanges)) {
              continue;
            }

            const snippetStart = Math.max(0, start - 32);
            const snippetEnd = Math.min(text.length, end + 32);
            matches.push({
              actId: act.id,
              actTitle: act.title,
              chapterId: chapter.id,
              chapterTitle: chapter.title,
              sceneId: scene.id,
              sceneTitle: scene.title,
              blockId: block.id,
              blockIndex,
              start,
              end,
              snippetBefore: (snippetStart > 0 ? '…' : '') + text.slice(snippetStart, start),
              matchedText: m[0],
              snippetAfter: text.slice(end, snippetEnd) + (snippetEnd < text.length ? '…' : ''),
            });
          }
        });
      }
    }
  }

  return matches;
}

export function replaceInProjectManuscript(
  project: Project,
  query: string,
  replacement: string,
  options: GlobalSearchOptions & { sceneIds?: string[] } = {}
): { project: Project; replacementsCount: number; affectedScenesCount: number } {
  const regex = buildSearchRegex(query, options);
  if (!regex) {
    return { project, replacementsCount: 0, affectedScenesCount: 0 };
  }

  const protectMentions = options.protectMentions !== false;
  const targetSceneSet = options.sceneIds ? new Set(options.sceneIds) : null;

  let replacementsCount = 0;
  let affectedScenesCount = 0;
  let totalWords = 0;

  const updatedActs = project.acts.map((act) => ({
    ...act,
    chapters: act.chapters.map((chapter) => ({
      ...chapter,
      scenes: chapter.scenes.map((scene) => {
        if (targetSceneSet && !targetSceneSet.has(scene.id)) {
          totalWords += scene.wordCount || 0;
          return scene;
        }

        const blocks = ensureBlocks(scene.content ?? '', scene.blocks, scene.id);
        let sceneReplacements = 0;

        const nextBlocks = blocks.map((block) => {
          const text = block.text || '';
          if (!text) return block;

          const mentionRanges = protectMentions ? getMentionRanges(text) : [];
          regex.lastIndex = 0;

          let result = '';
          let lastIndex = 0;
          let blockChanged = false;
          let m: RegExpExecArray | null;

          while ((m = regex.exec(text)) !== null) {
            if (m[0].length === 0) {
              regex.lastIndex++;
              continue;
            }
            const start = m.index;
            const end = start + m[0].length;

            if (protectMentions && overlapsMention(start, end, mentionRanges)) {
              continue;
            }

            result += text.slice(lastIndex, start) + replacement;
            lastIndex = end;
            sceneReplacements++;
            blockChanged = true;
          }

          if (!blockChanged) return block;
          result += text.slice(lastIndex);
          return { ...block, text: result };
        });

        if (sceneReplacements === 0) {
          totalWords += scene.wordCount || 0;
          return scene;
        }

        replacementsCount += sceneReplacements;
        affectedScenesCount++;

        const nextContent = blocksToText(nextBlocks);
        const nextWordCount = countWords(nextBlocks);
        totalWords += nextWordCount;

        return {
          ...scene,
          blocks: nextBlocks,
          content: nextContent,
          wordCount: nextWordCount,
        };
      }),
    })),
  }));

  return {
    project: {
      ...project,
      acts: updatedActs,
      totalWords,
      updatedAt: new Date().toISOString(),
    },
    replacementsCount,
    affectedScenesCount,
  };
}
