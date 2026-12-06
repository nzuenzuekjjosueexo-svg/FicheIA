"use client";

import Link from "next/link";
import { motion, type Variants } from "framer-motion";
import {
  ArrowRight,
  Zap,
  FileText,
  Brain,
  Sparkles,
  Upload,
  Wand2,
  BookOpenCheck,
  Heart,
} from "lucide-react";

/* Variants stagger pour le hero (chaque enfant 80 ms après le précédent). */
const heroContainer: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
};
const heroItem: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
  },
};

export default function Home() {
  return (
    <div className="flex flex-col">
      {/* -------- HERO -------- */}
      <section className="relative overflow-hidden">
        <div
          className="absolute inset-0 -z-10"
          style={{ background: "var(--c-hero-bg)" }}
        />
        <div
          className="absolute top-20 -left-32 w-96 h-96 rounded-full blur-3xl -z-10 animate-blob"
          style={{ backgroundColor: "var(--c-blob-1)" }}
        />
        <div
          className="absolute top-40 -right-32 w-96 h-96 rounded-full blur-3xl -z-10 animate-blob"
          style={{ backgroundColor: "var(--c-blob-2)", animationDelay: "-4s" }}
        />

        <motion.div
          variants={heroContainer}
          initial="hidden"
          animate="visible"
          className="max-w-6xl mx-auto px-6 py-20 sm:py-28 text-center"
        >
          <motion.div
            variants={heroItem}
            className="inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-medium mb-6 shadow-sm"
            style={{
              backgroundColor: "var(--c-surface)",
              borderColor: "var(--c-border)",
              color: "var(--c-primary)",
            }}
          >
            <Sparkles className="w-4 h-4" /> Propulsé par l&apos;IA Claude
          </motion.div>
          <motion.h1
            variants={heroItem}
            className="text-4xl sm:text-6xl font-bold tracking-tight leading-tight text-app"
          >
            Transforme tes cours en{" "}
            <span className="text-gradient-primary">fiches parfaites</span>
            <br className="hidden sm:block" /> en 30 secondes
          </motion.h1>
          <motion.p
            variants={heroItem}
            className="mt-6 max-w-2xl mx-auto text-lg sm:text-xl text-muted"
          >
            Collège, lycée ou supérieur : upload ton cours → fiche, flashcards,
            quiz et conseils pour le Brevet, le Bac ou tes partiels.
          </motion.p>
          <motion.div
            variants={heroItem}
            className="mt-10 flex flex-col sm:flex-row gap-4 justify-center"
          >
            <motion.span
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              className="inline-flex"
            >
              <Link
                href="/generate"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-primary px-8 py-4 text-base font-semibold text-white shadow-lg hover:shadow-xl transition-shadow"
              >
                Essayer gratuitement <ArrowRight className="w-5 h-5" />
              </Link>
            </motion.span>
            <motion.span
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              className="inline-flex"
            >
              <a
                href="#how"
                className="inline-flex items-center justify-center gap-2 rounded-full border bg-surface px-8 py-4 text-base font-semibold text-app hover:bg-surface-2 transition-colors"
                style={{ borderColor: "var(--c-border-strong)" }}
              >
                Voir comment ça marche
              </a>
            </motion.span>
          </motion.div>
          <motion.p variants={heroItem} className="mt-6 text-sm text-soft">
            ⚡ Essai sans compte · Sauvegarde avec inscription gratuite
          </motion.p>
        </motion.div>
      </section>

      {/* -------- FEATURES -------- */}
      <section className="max-w-6xl mx-auto px-6 py-20">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.45 }}
          className="text-center mb-12"
        >
          <h2 className="text-3xl sm:text-4xl font-bold text-app">
            Tout ce qu&apos;il te faut pour réviser
          </h2>
          <p className="mt-4 text-lg text-muted">
            Un cours uploadé → fiche, flashcards, quiz, pièges et coach IA,
            adaptés à ton épreuve
          </p>
        </motion.div>
        <motion.div
          className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-50px" }}
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: 0.12 } },
          }}
        >
          {[
            {
              icon: FileText,
              title: "Mode examen",
              desc: "Brevet, Bac, DS, partiel, oral ou QCM — la fiche s'adapte à ton épreuve.",
            },
            {
              icon: Brain,
              title: "Pièges & oral",
              desc: "Erreurs classiques, grille correcteur, questions type jury, fiche veille 24h.",
            },
            {
              icon: Zap,
              title: "Quiz adaptatif",
              desc: "Heatmap de lacunes + nouvelles questions sur tes notions faibles.",
            },
            {
              icon: BookOpenCheck,
              title: "Professeur fantôme",
              desc: "Pose des questions sur TON cours — réponses citant ta fiche.",
            },
            {
              icon: Wand2,
              title: "Modes pédagogiques",
              desc: "Storytelling, Feynman, bilingue, mindmap… en un clic.",
            },
            {
              icon: Heart,
              title: "Accompagnement réussite",
              desc: "Méthodo, gestion du stress et astuces numériques — pensé pour collège et lycée.",
            },
            {
              icon: Upload,
              title: "Dossiers UE",
              desc: "Plusieurs cours → synthèse transversale Premium (études sup.).",
            },
          ].map(({ icon: Icon, title, desc }) => (
            <motion.div
              key={title}
              variants={{
                hidden: { opacity: 0, y: 24 },
                visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
              }}
              whileHover={{ y: -4, transition: { duration: 0.2 } }}
              className="group rounded-2xl border bg-surface p-6 hover:shadow-lg transition-shadow"
              style={{ borderColor: "var(--c-border)" }}
            >
              <div className="w-12 h-12 rounded-xl bg-gradient-primary-br flex items-center justify-center text-white mb-4 shadow-md">
                <Icon className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-2 text-app">{title}</h3>
              <p className="text-muted">{desc}</p>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* -------- 3 ÉTAPES (avec animations au scroll) -------- */}
      <section
        id="how"
        className="py-20"
        style={{ background: "var(--c-hero-bg)" }}
      >
        <div className="max-w-6xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.45 }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl sm:text-4xl font-bold text-app">
              3 étapes, 30 secondes
            </h2>
          </motion.div>
          <motion.div
            className="grid sm:grid-cols-3 gap-8"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
            variants={{
              hidden: {},
              visible: { transition: { staggerChildren: 0.15 } },
            }}
          >
            {[
              {
                n: "1",
                icon: Upload,
                title: "Upload ton cours",
                desc: "PDF, photo, slides — tout ce que ton prof t'a donné.",
              },
              {
                n: "2",
                icon: Wand2,
                title: "L'IA bosse pour toi",
                desc: "Claude analyse, structure et résume en 30 secondes.",
              },
              {
                n: "3",
                icon: BookOpenCheck,
                title: "Révise mieux",
                desc: "Imprime, exporte ou révise directement dans l'app.",
              },
            ].map(({ n, icon: Icon, title, desc }) => (
              <motion.div
                key={n}
                variants={{
                  hidden: { opacity: 0, y: 32 },
                  visible: {
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
                  },
                }}
                className="text-center"
              >
                <div
                  className="mx-auto w-16 h-16 rounded-full bg-surface border-4 flex items-center justify-center mb-4 shadow-md relative"
                  style={{ borderColor: "var(--c-primary-soft)" }}
                >
                  <Icon
                    className="w-7 h-7"
                    style={{ color: "var(--c-primary)" }}
                  />
                  <span className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-gradient-primary-br text-white text-sm font-bold flex items-center justify-center shadow-sm">
                    {n}
                  </span>
                </div>
                <h3 className="text-xl font-bold mb-2 text-app">{title}</h3>
                <p className="text-muted">{desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* -------- CTA -------- */}
      <section className="max-w-4xl mx-auto px-6 py-20 text-center">
        <motion.h2
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.45 }}
          className="text-3xl sm:text-4xl font-bold text-app"
        >
          Prêt à diviser ton temps de révision par 3 ?
        </motion.h2>
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.45, delay: 0.08 }}
          className="mt-4 text-lg text-muted"
        >
          Rejoins les étudiants qui révisent plus intelligemment.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.45, delay: 0.15 }}
          className="inline-block mt-8"
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.97 }}
        >
          <Link
            href="/generate"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-primary px-8 py-4 text-base font-semibold text-white shadow-lg hover:shadow-xl transition-shadow"
          >
            Générer ma première fiche <ArrowRight className="w-5 h-5" />
          </Link>
        </motion.div>
      </section>
    </div>
  );
}
