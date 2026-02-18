import { create } from "zustand";
import { persist } from "zustand/middleware";

interface DocumentMeta {
  id: string;
  title: string;
  lastOpened: number;
}

interface DocumentState {
  documents: DocumentMeta[];
  currentDocId: string | null;
  addDocument: (doc: DocumentMeta) => void;
  updateDocTitle: (id: string, title: string) => void;
  setCurrentDoc: (id: string | null) => void;
  removeDocument: (id: string) => void;
}

export const useDocumentStore = create<DocumentState>()(
  persist(
    (set) => ({
      documents: [],
      currentDocId: null,

      addDocument: (doc) =>
        set((state) => {
          const exists = state.documents.find((d) => d.id === doc.id);
          if (exists) {
            return {
              documents: state.documents.map((d) =>
                d.id === doc.id ? { ...d, lastOpened: Date.now() } : d,
              ),
            };
          }
          return { documents: [...state.documents, doc] };
        }),

      updateDocTitle: (id, title) =>
        set((state) => ({
          documents: state.documents.map((d) => (d.id === id ? { ...d, title } : d)),
        })),

      setCurrentDoc: (id) => set({ currentDocId: id }),

      removeDocument: (id) =>
        set((state) => ({
          documents: state.documents.filter((d) => d.id !== id),
        })),
    }),
    {
      name: "syncspace-documents",
    },
  ),
);
