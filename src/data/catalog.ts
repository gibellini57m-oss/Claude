// Annuaire des écoles d'ingénieurs : données officielles ONISEP, sans ajout ni estimation.
// Source : « Idéo-Structures d'enseignement supérieur » (établissements de type « école d'ingénieurs »)
// croisé avec « Idéo-Actions de formation initiale — enseignement supérieur » (formations « diplôme d'ingénieur »).
// Licence ODbL : réutilisation libre avec mention de la source.
import raw from "./onisep-ecoles-ingenieurs.json";

export interface CatalogSchool {
  id: string; // identifiant ONISEP (ENS.xxxx)
  nom: string;
  sigle: string;
  statut: string; // public, privé, privé sous contrat
  commune: string;
  departement: string;
  region: string;
  universite: string | null;
  /** Spécialités tirées du libellé officiel des diplômes d'ingénieur (vide si non précisé). */
  specialites: string[];
  /** Sous-domaines ONISEP des diplômes d'ingénieur, les plus fréquents d'abord. */
  domaines: string[];
  /** Grandes familles de domaines ONISEP. */
  familles: string[];
  onisep: string;
}

export const CATALOG: CatalogSchool[] = raw as CatalogSchool[];

export const CATALOG_SOURCE = {
  label: "ONISEP — Idéo-Structures et Idéo-Actions de formation initiale",
  url: "https://www.data.gouv.fr/datasets/ideo-structures-denseignement-superieur",
  updated: "2026-12-01",
  licence: "ODbL",
};
