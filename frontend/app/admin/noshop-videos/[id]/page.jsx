"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import NoShopVideoForm, { fromApi } from "@/components/admin/NoShopVideoForm";
import { adminRequest } from "@/lib/admin/api";
import { LoadingState, ErrorState } from "@/components/admin/ui/States";

export default function EditNoShopVideoPage() {
  const { id } = useParams();
  const [video, setVideo] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    adminRequest(`/noshop/videos/${id}`)
      .then((data) => active && setVideo(data))
      .catch((err) => active && setError(err.message));
    return () => { active = false; };
  }, [id]);

  if (error) return <ErrorState message={error} />;
  if (!video) return <LoadingState />;

  return <NoShopVideoForm key={video.id} videoId={video.id} initial={fromApi(video)} />;
}
