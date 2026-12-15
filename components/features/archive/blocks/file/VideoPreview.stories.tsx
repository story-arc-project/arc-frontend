import { useEffect, useState } from "react"
import { expect, waitFor, within } from "storybook/test"
import type { Meta, StoryObj } from "@storybook/nextjs"

import VideoPreview from "./VideoPreview"
import { sampleVideoFile } from "../../__fixtures__/archive.fixtures"

const meta: Meta<typeof VideoPreview> = {
  title: "Features/Archive/Blocks/File/VideoPreview",
  component: VideoPreview,
  parameters: {
    layout: "padded",
  },
}

export default meta

type Story = StoryObj<typeof VideoPreview>

export const Default: Story = {
  args: {
    name: sampleVideoFile.name,
    url: sampleVideoFile.url,
    mimeType: sampleVideoFile.mimeType,
  },
}

export const WithDeleteButton: Story = {
  args: {
    name: sampleVideoFile.name,
    url: sampleVideoFile.url,
    mimeType: sampleVideoFile.mimeType,
    onDelete: () => {},
  },
}


function RecordedLandscapeVideo({ narrow = false }: { narrow?: boolean }) {
  const [url, setUrl] = useState("")
  const [removed, setRemoved] = useState(false)

  useEffect(() => {
    const canvas = document.createElement("canvas")
    canvas.width = 1280
    canvas.height = 320
    const context = canvas.getContext("2d")
    if (!context) return

    const stream = canvas.captureStream(24)
    const recorder = new MediaRecorder(stream, { mimeType: "video/webm" })
    let clipUrl = ""
    let frame = 0
    recorder.ondataavailable = ({ data }) => {
      if (data.size) {
        clipUrl = URL.createObjectURL(data)
        setUrl(clipUrl)
      }
    }
    recorder.start()
    const draw = () => {
      context.fillStyle = "#234047"
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.fillStyle = "#e0e8dd"
      context.font = "64px sans-serif"
      context.fillText("Local video preview", 58, 125)
      context.fillStyle = "#f1a557"
      context.fillRect(58 + frame * 28, 170, 180, 48)
      frame += 1
      if (frame === 12) {
        window.clearInterval(timer)
        recorder.stop()
      }
    }
    const timer = window.setInterval(draw, 45)

    return () => {
      window.clearInterval(timer)
      recorder.ondataavailable = null
      if (recorder.state !== "inactive") recorder.stop()
      stream.getTracks().forEach(track => track.stop())
      if (clipUrl) URL.revokeObjectURL(clipUrl)
    }
  }, [])

  return (
    <div className={narrow ? "w-[170px]" : "w-full max-w-[390px]"}>
      {removed ? <p>첨부가 삭제됐어요.</p> : url && (
        <VideoPreview name="로컬 테스트 영상" url={url} mimeType="video/webm" onDelete={() => setRemoved(true)} />
      )}
    </div>
  )
}

const verifyLoadedRemovalTarget: Story["play"] = async ({ canvasElement }) => {
  const target = await within(canvasElement).findByRole("button", { name: "첨부 삭제" })
  const video = canvasElement.querySelector("video")!
  await waitFor(() => expect(video.readyState).toBeGreaterThanOrEqual(1))
  const player = video.getBoundingClientRect()
  const button = target.getBoundingClientRect()

  if (window.innerWidth < 640) {
    expect(button.width).toBe(44)
    expect(button.height).toBe(44)
    expect(button.top).toBeGreaterThanOrEqual(player.bottom)
  } else {
    expect(button.width).toBe(32)
    expect(button.height).toBe(32)
    expect(button.top).toBeLessThan(player.bottom)
    expect(button.right).toBeLessThan(player.right)
  }
}

export const LoadedLandscape: Story = {
  render: () => <RecordedLandscapeVideo />,
  play: verifyLoadedRemovalTarget,
}

export const LoadedLandscapeInNarrowCard: Story = {
  render: () => <RecordedLandscapeVideo narrow />,
  play: verifyLoadedRemovalTarget,
}
