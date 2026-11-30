#include "VibeBlingSubsystem.h"
TArray<FName> UVibeBlingSubsystem::GetCueCatalog() const
{
	return {
		FName("GameplayCue.Vibe.Catch.Shard"),
		FName("GameplayCue.Vibe.Catch.Golden"),
		FName("GameplayCue.Vibe.Miss.Volatile"),
		FName("GameplayCue.Vibe.Streak.Milestone"),
		FName("GameplayCue.Vibe.Yuga.Shift"),
		FName("GameplayCue.Vibe.Epoch.Event"),
		FName("Niagara.Vibe.MatchBurst"),
		FName("Niagara.Vibe.VoidTide"),
		FName("Niagara.Vibe.DoctrineRain"),
	};
}
void UVibeBlingSubsystem::PlayCue(FName CueName, FVector Location)
{
	UE_LOG(LogTemp, Verbose, TEXT("Vibe bling %s @ %s"), *CueName.ToString(), *Location.ToCompactString());
}
