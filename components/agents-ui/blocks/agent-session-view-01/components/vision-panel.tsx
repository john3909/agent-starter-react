'use client';

import React, { useEffect, useState } from 'react';
import { RoomEvent, type RemoteParticipant } from 'livekit-client';
import { useRoomContext } from '@livekit/components-react';
import { cn } from '@/lib/shadcn/utils';

const VISION_FRAME_TOPIC = 'vision_frame';

interface VisionFramePayload {
  count: number;
  image: string;
}

export function VisionPanel({ className }: { className?: string }) {
  const room = useRoomContext();
  const [latestFrame, setLatestFrame] = useState<string | null>(null);
  const [count, setCount] = useState(0);

  useEffect(() => {
    console.log('[VisionPanel] mounted, room:', room?.name);
    if (!room) return;

    const decoder = new TextDecoder();
    const handler = (
      payload: Uint8Array,
      _participant?: RemoteParticipant,
      _kind?: unknown,
      topic?: string
    ) => {
      console.log('[VisionPanel] DataReceived topic=', topic, 'bytes=', payload.length);
      if (topic !== VISION_FRAME_TOPIC) return;
      try {
        const data = JSON.parse(decoder.decode(payload)) as VisionFramePayload;
        console.log('[VisionPanel] vision_frame received, count=', data.count);
        setLatestFrame(data.image);
        setCount(data.count);
      } catch (err) {
        console.error('[VisionPanel] failed to parse vision_frame payload', err);
      }
    };

    room.on(RoomEvent.DataReceived, handler);
    return () => {
      room.off(RoomEvent.DataReceived, handler);
    };
  }, [room]);

  if (!latestFrame && count === 0) return null;

  return (
    <div
      className={cn(
        'bg-muted relative aspect-video h-[90px] overflow-hidden rounded-md drop-shadow-lg/20',
        className
      )}
      title="Most recent snapshot sent to the LLM"
    >
      {latestFrame && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={latestFrame}
          alt="latest snapshot sent to the LLM"
          className="h-full w-full object-cover"
        />
      )}
      <div className="absolute right-1 bottom-1 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-medium text-white tabular-nums">
        {count} sent
      </div>
    </div>
  );
}
