// The data boundary: import data access from here, never from @/integrations/supabase/client.
export { authClient, browserDb, type Db } from "./db";
export { facilitiesRepo } from "./facilities";
export { impactRepo } from "./impact";
export { knowledgeRepo } from "./knowledge";
export { nutritionRepo } from "./nutrition";
export { recordsRepo } from "./records";
export { reviewsRepo } from "./reviews";
export { rolesRepo } from "./roles";
