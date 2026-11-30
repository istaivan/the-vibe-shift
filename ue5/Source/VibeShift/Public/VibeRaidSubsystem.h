#pragma once
#include "CoreMinimal.h"
#include "Subsystems/GameInstanceSubsystem.h"
#include "VibeRaidSubsystem.generated.h"
UCLASS()
class VIBESHIFT_API UVibeRaidSubsystem : public UGameInstanceSubsystem
{
	GENERATED_BODY()
public:
	UFUNCTION(BlueprintCallable, Category="Vibe") int32 StartLives() const;
	UFUNCTION(BlueprintCallable, Category="Vibe") int32 MasteryStars(int32 Score, int32 Wave, int32 PeakStreak) const;
	UFUNCTION(BlueprintCallable, Category="Vibe") int32 HotStreakMultX100(int32 Streak) const;
	UFUNCTION(BlueprintCallable, Category="Vibe") int32 YugaIndex(int32 Wave) const;
	UFUNCTION(BlueprintCallable, Category="Vibe") int32 YugaBeltMultX100(int32 Yuga) const;
	UFUNCTION(BlueprintCallable, Category="Vibe") int32 YugaScoreMultX100(int32 Yuga) const;
	UFUNCTION(BlueprintCallable, Category="Vibe") int32 MatchScore(int32 N) const;
	UFUNCTION(BlueprintCallable, Category="Vibe") int32 EpochEventCount() const;
};
