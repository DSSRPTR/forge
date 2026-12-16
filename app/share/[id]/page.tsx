import { SharePlate } from "../../../src/components/SharePlate";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SharePlate id={id} />;
}
