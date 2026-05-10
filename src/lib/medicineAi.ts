export async function compareMedicineWithSeaLion({
  registeredImageUrl,
  verificationImageUrl,
}: {
  registeredImageUrl: string
  verificationImageUrl: string
}) {
  console.log('POC AI check')
  console.log('Registered:', registeredImageUrl)
  console.log('Verification:', verificationImageUrl)

  return {
    match: true,
    confidence: 0.95,
    reason:
      'POC simulated AI verification: medicine appears to match the registered photo.',
  }
}