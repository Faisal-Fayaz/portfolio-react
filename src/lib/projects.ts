import { data, isCodeRepo } from './stats';
import type { PublishedPackage, RepoItem } from '@/types/github';

type Story = {
  title: string;
  stack: string[];
  summary: string;
  detail: string;
  result: string;
  art: string;
};

export const stories: Record<string, Story> = {
  sidekick: {
    title: 'Sidekick',
    stack: ['Python', 'Ollama', 'Textual'],
    summary: 'A local coding assistant that reviews diffs and runs tests from your terminal.',
    detail:
      'I wanted a code reviewer I could use on a laptop without sending a repository to a cloud service. I built a terminal interface around Ollama and made the review engine check each finding against a real line and an exact quote from the diff.',
    result:
      'Sidekick shows the plan before it writes files or runs a command. After an edit, it runs the project’s checks and reports which ones passed, failed, or couldn’t run.',
    art: 'terminal',
  },
  blackbox: {
    title: 'Blackbox',
    stack: ['Node.js', 'MCP', 'JSON-RPC'],
    summary:
      'A flight recorder for AI agents. Replay a run offline or change a step and compare the results.',
    detail:
      'An agent changed a file. Was it responding to a prompt, a tool result, or something it read earlier? I built a recorder that saves model responses, tool calls and file changes together on one timeline.',
    result:
      'Blackbox redacts secrets before saving a run. You can replay the recording offline, branch from a single decision, and inspect the resulting diff in a standalone HTML report.',
    art: 'tape',
  },
  quantprobe: {
    title: 'QuantProbe',
    stack: ['Python', 'PyTorch', 'llama.cpp'],
    summary: 'Finds where compressing a language model breaks a task and which layers need more precision.',
    detail:
      'A compressed model can still write fluent text while failing to produce valid JSON. I built QuantProbe to test how individual layers affect real tasks and give the most sensitive weights more bits within a fixed memory budget.',
    result:
      'On Qwen2.5-0.5B with torchao, my 4.75-bit recipe passed 17 of 18 held-out tasks. Uniform 4-bit weights passed 14. The project includes the tests, settings and raw results.',
    art: 'cube',
  },
};

const summaries: Record<string, string> = {
  'portfolio-react': 'This portfolio, built with React, TypeScript, and Vite. It turns public GitHub activity into interactive project stories.',
  'wild-roads':
    'A Three.js survival game with procedural terrain, animal behavior and a day and night cycle.',
  'codebase-xray':
    'Maps dependencies, churn and code complexity to help developers navigate unfamiliar repositories.',
  IONSTORM: 'A WebGPU arcade shooter with a WebGL fallback and offline play.',
  ecomind: 'A local voice notebook that turns speech into searchable topics, tasks and projects.',
  'signal-speech-to-text':
    'Self-hosted speech transcription with timestamps and confidence scores for each word.',
};

export const projects = data.repos.filter(isCodeRepo);
export const featured = Object.keys(stories).flatMap((name) => projects.filter((repo) => repo.name === name));
export const titleFor = (repo: RepoItem) => stories[repo.name]?.title ?? repo.name;
export const summaryFor = (repo: RepoItem) =>
  stories[repo.name]?.summary ?? summaries[repo.name] ?? repo.description;
export const installFor = (pkg: PublishedPackage) =>
  pkg.registry === 'PyPI'
    ? `pip install ${pkg.name}`
    : `npm install ${pkg.repo === 'toolwall' ? '' : '-g '}${pkg.name}`;
