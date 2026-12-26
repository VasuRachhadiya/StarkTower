export interface OpenSourceLicenseEntry {
  name: string;
  version: string;
  license: string;
  category: 'runtime' | 'tooling';
}

/**
 * Generated strictly from actual installed dependencies verified in package.json / node_modules.
 */
export const OPEN_SOURCE_LICENSES: OpenSourceLicenseEntry[] = [
  { name: '@react-three/drei', version: '10.7.9', license: 'MIT', category: 'runtime' },
  { name: '@react-three/fiber', version: '9.8.2', license: 'MIT', category: 'runtime' },
  { name: '@react-three/postprocessing', version: '3.2.2', license: 'MIT', category: 'runtime' },
  { name: 'lucide-react', version: '0.475.0', license: 'ISC', category: 'runtime' },
  { name: 'postprocessing', version: '6.39.6', license: 'Zlib', category: 'runtime' },
  { name: 'react', version: '19.3.1', license: 'MIT', category: 'runtime' },
  { name: 'react-dom', version: '19.3.1', license: 'MIT', category: 'runtime' },
  { name: 'three', version: '0.174.0', license: 'MIT', category: 'runtime' },
  { name: 'zustand', version: '5.1.1', license: 'MIT', category: 'runtime' },
  { name: '@tailwindcss/vite', version: '4.3.5', license: 'MIT', category: 'tooling' },
  { name: '@types/react', version: '19.3.4', license: 'MIT', category: 'tooling' },
  { name: '@types/react-dom', version: '19.3.0', license: 'MIT', category: 'tooling' },
  { name: '@types/three', version: '0.174.0', license: 'MIT', category: 'tooling' },
  { name: '@vitejs/plugin-react', version: '4.7.0', license: 'MIT', category: 'tooling' },
  { name: 'tailwindcss', version: '4.3.5', license: 'MIT', category: 'tooling' },
  { name: 'typescript', version: '5.9.3', license: 'Apache-2.0', category: 'tooling' },
  { name: 'vite', version: '6.4.6', license: 'MIT', category: 'tooling' },
];
