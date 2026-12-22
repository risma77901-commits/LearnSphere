import type { Picture } from "@learnsphere/protocol/shared";
import type { ComponentType } from "react";
import { Plates } from "./Plates";
import { Sampling } from "./Sampling";
import { Selection } from "./Selection";

export const SIMS: Record<Picture, ComponentType> = { plates: Plates, selection: Selection, sampling: Sampling };
