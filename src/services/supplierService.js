import { supabase } from "../supabaseClient";

export async function createSupplier(data) {
  return await supabase
    .from("suppliers")
    .insert(data)
    .select()
    .single();
}

export async function addSupplier(data) {
  return await supabase.from("onboarding_docs").insert(data);
}

export async function getSuppliers() {
  return await supabase
    .from("onboarding_docs")
    .select("*, suppliers(full_name, email)");
}

export async function getInvoiceSuppliers() {
  return await supabase
    .from("suppliers")
    .select("id, full_name")
    .order("full_name", { ascending: true });
}

export async function updateSupplierStatus(id, status) {
  return await supabase
    .from("onboarding_docs")
    .update({ verification_status: status })
    .eq("id", id);
}
